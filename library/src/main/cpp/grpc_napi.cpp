/*
 * Copyright (c) 2024 Shenzhen Kaihong Digital Industry Development Co., Ltd.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// NAPI bridge between the ArkTS/TS gRPC facade (@ohos/grpc style) and the
// gRPC C core. This file is the whole NAPI module (libgrpc_napi.so, see
// napi_init.cpp); RegisterGrpcCoreNapi() defines all of its exports.
//
// This layer is deliberately thin and never blocks or touches grpc_call from
// another thread:
//   * every export only validates its arguments, calls a non-blocking
//     grpc_ohos::Call/Channel method on the JS thread and returns a Promise;
//   * batch completions arrive on the gRPC completion thread (see
//     grpc_core.cpp) and are handed back to the JS thread through a
//     single-shot napi_threadsafe_function that settles the Promise;
//   * every export is wrapped in a try/catch so a C++ exception (e.g.
//     bad_alloc) surfaces as a JS error instead of terminating the process.
//
// Data crossing the bridge is copied once per direction: message bytes are
// copied out of the JS typed array on the JS thread (the batch needs its own
// copy) and into a fresh typed array when a message arrives. Metadata travels
// as two parallel arrays (keys, values); `-bin` values are raw bytes
// (Uint8Array) on both sides, so no base64 round trip is needed.

#include <napi/native_api.h>

#include <grpc/grpc.h>

#include <cstdint>
#include <cstring>
#include <functional>
#include <map>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <string>
#include <vector>

#include "grpc_core.h"

namespace {

using grpc_ohos::Call;
using grpc_ohos::Channel;
using grpc_ohos::ChannelArg;
using grpc_ohos::ChannelArgs;
using grpc_ohos::MetadataMap;
using grpc_ohos::OpCallback;
using grpc_ohos::OpResult;
using grpc_ohos::Status;

// ── Handle registry (short critical sections only) ─────────────────────────

std::mutex g_mu;
int64_t g_nextHandle = 1;
std::map<int64_t, std::shared_ptr<Channel>> g_channels;
std::map<int64_t, std::shared_ptr<Call>> g_calls;

int64_t RegisterChannel(std::shared_ptr<Channel> c) {
  std::lock_guard<std::mutex> lock(g_mu);
  int64_t h = g_nextHandle++;
  g_channels[h] = std::move(c);
  return h;
}

int64_t RegisterCall(std::shared_ptr<Call> c) {
  std::lock_guard<std::mutex> lock(g_mu);
  int64_t h = g_nextHandle++;
  g_calls[h] = std::move(c);
  return h;
}

std::shared_ptr<Channel> GetChannel(int64_t h) {
  std::lock_guard<std::mutex> lock(g_mu);
  auto it = g_channels.find(h);
  return it == g_channels.end() ? nullptr : it->second;
}

std::shared_ptr<Call> GetCall(int64_t h) {
  std::lock_guard<std::mutex> lock(g_mu);
  auto it = g_calls.find(h);
  return it == g_calls.end() ? nullptr : it->second;
}

// Looks a call up and throws std::invalid_argument for an unknown handle
// (Guard turns it into a JS Error).
std::shared_ptr<Call> RequireCall(int64_t h, const char* exportName) {
  auto call = GetCall(h);
  if (!call) {
    throw std::invalid_argument(std::string(exportName) + ": invalid call handle");
  }
  return call;
}

void RemoveCall(int64_t h) {
  std::lock_guard<std::mutex> lock(g_mu);
  g_calls.erase(h);
}

// ── napi value helpers (all defensive: wrong JS types fall back to defaults) ──

napi_valuetype TypeOf(napi_env env, napi_value v) {
  napi_valuetype t = napi_undefined;
  if (v == nullptr || napi_typeof(env, v, &t) != napi_ok) {
    return napi_undefined;
  }
  return t;
}

std::string GetString(napi_env env, napi_value v) {
  size_t len = 0;
  if (napi_get_value_string_utf8(env, v, nullptr, 0, &len) != napi_ok) {
    return "";
  }
  std::string s(len, '\0');
  size_t written = 0;
  if (napi_get_value_string_utf8(env, v, &s[0], len + 1, &written) != napi_ok) {
    return "";
  }
  s.resize(written);
  return s;
}

// Numbers (JS) → int64; anything else yields 0 (an invalid handle).
int64_t GetInt64(napi_env env, napi_value v) {
  if (TypeOf(env, v) != napi_number) {
    return 0;
  }
  double d = 0;
  if (napi_get_value_double(env, v, &d) != napi_ok) {
    return 0;
  }
  if (d < 0 || d > 9007199254740992.0) {  // 2^53: outside the safe integer range
    return 0;
  }
  return static_cast<int64_t>(d);
}

bool GetBool(napi_env env, napi_value v, bool def) {
  if (TypeOf(env, v) != napi_boolean) {
    return def;
  }
  bool r = def;
  napi_get_value_bool(env, v, &r);
  return r;
}

napi_value GetNamed(napi_env env, napi_value obj, const char* key) {
  napi_value v = nullptr;
  napi_get_named_property(env, obj, key, &v);
  return v;
}

bool GetBoolProp(napi_env env, napi_value obj, const char* key, bool def) {
  bool has = false;
  if (napi_has_named_property(env, obj, key, &has) != napi_ok || !has) {
    return def;
  }
  return GetBool(env, GetNamed(env, obj, key), def);
}

// Accepts a JS Uint8Array and reports its bytes. The pointer stays valid as
// long as the JS value does (i.e. for the duration of the export call).
bool GetBytes(napi_env env, napi_value v, const uint8_t** data, size_t* length) {
  bool isTyped = false;
  napi_is_typedarray(env, v, &isTyped);
  if (!isTyped) {
    return false;
  }
  napi_typedarray_type type = napi_uint8_array;
  void* dataPtr = nullptr;
  size_t len = 0;
  napi_value arraybuffer;
  size_t offset = 0;
  if (napi_get_typedarray_info(env, v, &type, &len, &dataPtr, &arraybuffer,
                               &offset) != napi_ok ||
      type != napi_uint8_array) {
    return false;
  }
  *data = static_cast<const uint8_t*>(dataPtr);
  *length = len;
  return true;
}

napi_value MakeBytes(napi_env env, const void* data, size_t len) {
  napi_value arraybuffer;
  void* out = nullptr;
  napi_create_arraybuffer(env, len, &out, &arraybuffer);
  if (len > 0 && out != nullptr && data != nullptr) {
    memcpy(out, data, len);
  }
  napi_value typed;
  napi_create_typedarray(env, napi_uint8_array, len, arraybuffer, 0, &typed);
  return typed;
}

napi_value MakeString(napi_env env, const std::string& s) {
  napi_value v;
  napi_create_string_utf8(env, s.c_str(), s.size(), &v);
  return v;
}

napi_value MakeError(napi_env env, int code, const std::string& details) {
  std::string text = "gRPC error [" + std::to_string(code) + "]: " + details;
  napi_value err;
  napi_create_error(env, nullptr, MakeString(env, text), &err);
  napi_value c;
  napi_create_int32(env, code, &c);
  napi_set_named_property(env, err, "code", c);
  napi_set_named_property(env, err, "details", MakeString(env, details));
  return err;
}

napi_value MakeError(napi_env env, const Status& s) {
  return MakeError(env, s.code, s.details);
}

// Runs an export body; converts any C++ exception into a JS error.
template <typename F>
napi_value Guard(napi_env env, F&& body) {
  try {
    return body();
  } catch (const std::exception& e) {
    napi_throw_error(env, nullptr, (std::string("gRPC native error: ") + e.what()).c_str());
    return nullptr;
  } catch (...) {
    napi_throw_error(env, nullptr, "gRPC native error: unknown exception");
    return nullptr;
  }
}

// ── Metadata: JS parallel arrays (keys, values) ↔ MetadataMap ──────────────

// JS string[] + (string | Uint8Array)[] → MetadataMap. Returns an empty
// string on success, otherwise the message of a TypeError to throw.
std::string ReadMetadata(napi_env env, napi_value keys, napi_value values,
                         MetadataMap* md) {
  uint32_t keyCount = 0;
  uint32_t valueCount = 0;
  if (napi_get_array_length(env, keys, &keyCount) != napi_ok ||
      napi_get_array_length(env, values, &valueCount) != napi_ok) {
    return "metadata keys and values must be arrays";
  }
  if (keyCount != valueCount) {
    return "metadata keys and values must have the same length";
  }
  for (uint32_t i = 0; i < keyCount; i++) {
    napi_value keyVal;
    napi_value valVal;
    if (napi_get_element(env, keys, i, &keyVal) != napi_ok ||
        napi_get_element(env, values, i, &valVal) != napi_ok) {
      return "metadata keys and values must be arrays";
    }
    if (TypeOf(env, keyVal) != napi_string) {
      return "metadata keys must be strings";
    }
    std::string key = GetString(env, keyVal);
    std::string value;
    if (TypeOf(env, valVal) == napi_string) {
      value = GetString(env, valVal);
    } else {
      const uint8_t* bytes = nullptr;
      size_t len = 0;
      if (!GetBytes(env, valVal, &bytes, &len)) {
        return "Metadata value for key \"" + key +
               "\" must be a string or a Uint8Array";
      }
      value.assign(reinterpret_cast<const char*>(bytes), len);
    }
    md->emplace_back(std::move(key), std::move(value));
  }
  return "";
}

// MetadataMap → JS {keys: string[], values: (string | Uint8Array)[]}. Every
// entry becomes one element pair, so repeated keys are preserved.
napi_value MetadataToJs(napi_env env, const MetadataMap& md) {
  napi_value keys;
  napi_value values;
  napi_create_array_with_length(env, md.size(), &keys);
  napi_create_array_with_length(env, md.size(), &values);
  size_t i = 0;
  for (const auto& kv : md) {
    napi_set_element(env, keys, i, MakeString(env, kv.first));
    napi_value value;
    if (kv.first.size() >= 4 &&
        kv.first.compare(kv.first.size() - 4, 4, "-bin") == 0) {
      // Binary metadata is raw bytes on the wire; hand it over as such.
      value = MakeBytes(env, kv.second.data(), kv.second.size());
    } else {
      value = MakeString(env, kv.second);
    }
    napi_set_element(env, values, i, value);
    i++;
  }
  napi_value obj;
  napi_create_object(env, &obj);
  napi_set_named_property(env, obj, "keys", keys);
  napi_set_named_property(env, obj, "values", values);
  return obj;
}

// ── Promise settlement for one gRPC operation ───────────────────────────────

enum class ResultKind { VOID, METADATA, MESSAGE, STATUS, STATE };

struct OpCtx {
  napi_env env = nullptr;
  napi_deferred deferred = nullptr;
  napi_threadsafe_function tsfn = nullptr;
  ResultKind kind = ResultKind::VOID;
  OpResult result;
  // STATUS only: the call whose auth context is read (on the JS thread) when
  // the final status arrives, and shipped with it.
  std::shared_ptr<Call> authCall;
  // JS thread, run once after the Promise has been settled (registry cleanup).
  std::function<void()> afterSettle;
  // Guards result / inlinePhase / queued: the decision "who settles this
  // operation" (JS thread inline vs. via the TSFN) is made atomically.
  std::mutex mu;
  bool inlinePhase = true;  // JS thread is still inside the starter
  bool done = false;        // result has been stored
  bool queued = false;      // completion thread queued the TSFN notification
};

napi_value BuildResult(napi_env env, ResultKind kind, const OpResult& r) {
  napi_value res;
  switch (kind) {
    case ResultKind::METADATA:
      return MetadataToJs(env, r.metadata);
    case ResultKind::MESSAGE: {
      if (r.eof) {
        napi_get_null(env, &res);
        return res;
      }
      if (!GRPC_SLICE_IS_EMPTY(r.messageSlice)) {
        // Single-slice message: the one and only copy, into the JS array.
        return MakeBytes(env, GRPC_SLICE_START_PTR(r.messageSlice),
                         GRPC_SLICE_LENGTH(r.messageSlice));
      }
      return MakeBytes(env, r.message.data(), r.message.size());
    }
    case ResultKind::STATUS: {
      napi_create_object(env, &res);
      napi_value c;
      napi_create_int32(env, r.code, &c);
      napi_set_named_property(env, res, "code", c);
      napi_set_named_property(env, res, "details", MakeString(env, r.details));
      napi_set_named_property(env, res, "metadata", MetadataToJs(env, r.metadata));
      napi_value auth;
      if (r.authContext.empty()) {
        napi_get_null(env, &auth);
      } else {
        auth = MetadataToJs(env, r.authContext);
      }
      napi_set_named_property(env, res, "authContext", auth);
      return res;
    }
    case ResultKind::STATE: {
      napi_value s;
      napi_create_int32(env, r.code, &s);
      return s;
    }
    case ResultKind::VOID:
    default:
      napi_get_undefined(env, &res);
      return res;
  }
}

void Settle(napi_env env, OpCtx* ctx) {
  napi_value value;
  bool rejected = !ctx->result.status.ok();
  if (rejected) {
    value = MakeError(env, ctx->result.status);
  } else {
    value = BuildResult(env, ctx->kind, ctx->result);
  }
  if (value == nullptr) {
    rejected = true;
    value = MakeError(env, GRPC_STATUS_INTERNAL, "Failed to build result");
  }
  if (rejected) {
    napi_reject_deferred(env, ctx->deferred, value);
  } else {
    napi_resolve_deferred(env, ctx->deferred, value);
  }
}

// JS thread. Releases the single-shot TSFN and frees the context.
void DisposeCtx(OpCtx* ctx) {
  if (ctx->afterSettle) {
    ctx->afterSettle();
    ctx->afterSettle = nullptr;
  }
  if (ctx->tsfn != nullptr) {
    napi_release_threadsafe_function(ctx->tsfn, napi_tsfn_release);
    ctx->tsfn = nullptr;
  }
  delete ctx;
}

// Called by the runtime on the JS thread once the completion thread has
// queued a notification (env == nullptr only while the env is being torn
// down, in which case the Promise can no longer be settled).
void CallJs(napi_env env, napi_value /*js_callback*/, void* context,
            void* /*data*/) {
  auto* ctx = static_cast<OpCtx*>(context);
  if (env != nullptr) {
    if (ctx->authCall && ctx->kind == ResultKind::STATUS) {
      // JS thread, at completion time: the call is bound to its transport
      // by now, so the auth context (if any) is complete. An empty result
      // simply yields a null authContext.
      ctx->authCall->GetAuthContext(&ctx->result.authContext);
    }
    Settle(env, ctx);
  }
  if (ctx->afterSettle) {
    ctx->afterSettle();
    ctx->afterSettle = nullptr;
  }
  // Releasing from inside the JS callback is the documented way to free a
  // single-shot thread-safe function.
  napi_release_threadsafe_function(ctx->tsfn, napi_tsfn_release);
  ctx->tsfn = nullptr;
  delete ctx;
}

// Completion thread (or the JS thread for inline results). Invoked exactly
// once per operation.
void Deliver(OpCtx* ctx, OpResult r) {
  std::lock_guard<std::mutex> lock(ctx->mu);
  ctx->result = std::move(r);
  ctx->done = true;
  if (ctx->inlinePhase) {
    return;  // the JS thread settles it right after the starter returns
  }
  // Unbounded queue: never blocks and never returns napi_queue_full.
  ctx->queued = true;
  napi_call_threadsafe_function(ctx->tsfn, nullptr, napi_tsfn_nonblocking);
}

// Runs `starter` (which invokes its callback exactly once — inline on the JS
// thread, or later on the completion thread) and returns a Promise that is
// settled with the callback's OpResult.
napi_value StartOp(napi_env env, ResultKind kind,
                   const std::function<bool(OpCallback)>& starter,
                   std::function<void()> afterSettle = nullptr,
                   std::shared_ptr<Call> authCall = nullptr) {
  auto* ctx = new OpCtx();
  ctx->env = env;
  ctx->kind = kind;
  ctx->authCall = std::move(authCall);
  ctx->afterSettle = std::move(afterSettle);
  napi_value promise;
  napi_create_promise(env, &ctx->deferred, &promise);

  napi_value name;
  napi_create_string_utf8(env, "grpcOp", NAPI_AUTO_LENGTH, &name);
  napi_status st = napi_create_threadsafe_function(
      env, nullptr, nullptr, name, 0, 1, nullptr, nullptr, ctx, CallJs, &ctx->tsfn);
  if (st != napi_ok) {
    if (ctx->afterSettle) {
      ctx->afterSettle();
    }
    napi_reject_deferred(env, ctx->deferred,
                         MakeError(env, GRPC_STATUS_INTERNAL,
                                   "Failed to create thread-safe function"));
    delete ctx;
    return promise;
  }

  bool starterFailed = false;
  std::string starterError;
  try {
    // The wrapper moves the result into the context exactly once, whether
    // the completion arrives inline here or later on the completion thread.
    starter([ctx](OpResult r) { Deliver(ctx, std::move(r)); });
  } catch (const std::exception& e) {
    starterFailed = true;
    starterError = e.what();
  } catch (...) {
    starterFailed = true;
    starterError = "unknown exception";
  }

  bool settleHere = false;
  bool queued = false;
  {
    std::lock_guard<std::mutex> lock(ctx->mu);
    ctx->inlinePhase = false;
    // Past this point the completion thread can no longer queue a
    // notification, so `queued` is final.
    queued = ctx->queued;
    settleHere = !starterFailed && ctx->done && !ctx->queued;
  }
  if (queued) {
    return promise;  // CallJs() settles it and frees the context
  }
  if (starterFailed) {
    napi_reject_deferred(env, ctx->deferred,
                         MakeError(env, GRPC_STATUS_INTERNAL,
                                   "Failed to start operation: " + starterError));
    DisposeCtx(ctx);
  } else if (settleHere) {
    Settle(env, ctx);
    DisposeCtx(ctx);
  }
  return promise;
}

// ── Channel APIs ────────────────────────────────────────────────────────────

napi_value ChannelCreate(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 2;
    napi_value args[2] = {nullptr, nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    if (argc < 1 || TypeOf(env, args[0]) != napi_string) {
      napi_throw_type_error(env, nullptr, "grpcChannelCreate: target (string) is required");
      return nullptr;
    }
    ChannelArgs opts;
    if (argc >= 2 && TypeOf(env, args[1]) == napi_object) {
      napi_value o = args[1];
      opts.secure = GetBoolProp(env, o, "secure", false);
      opts.pemRootCerts = GetString(env, GetNamed(env, o, "pemRootCerts"));
      opts.pemPrivateKey = GetString(env, GetNamed(env, o, "pemPrivateKey"));
      opts.pemCertChain = GetString(env, GetNamed(env, o, "pemCertChain"));
      napi_value argKeys = GetNamed(env, o, "argKeys");
      napi_value argValues = GetNamed(env, o, "argValues");
      uint32_t keyCount = 0;
      uint32_t valueCount = 0;
      if (napi_get_array_length(env, argKeys, &keyCount) != napi_ok ||
          napi_get_array_length(env, argValues, &valueCount) != napi_ok) {
        // No (valid) channel option arrays: no options.
        keyCount = 0;
        valueCount = 0;
      }
      if (keyCount != valueCount) {
        napi_throw_type_error(env, nullptr, "grpcChannelCreate: argKeys and argValues must have the same length");
        return nullptr;
      }
      for (uint32_t i = 0; i < keyCount; i++) {
        napi_value keyVal;
        napi_value valVal;
        napi_get_element(env, argKeys, i, &keyVal);
        napi_get_element(env, argValues, i, &valVal);
        ChannelArg arg;
        if (TypeOf(env, keyVal) != napi_string) {
          napi_throw_type_error(env, nullptr, "grpcChannelCreate: channel option names must be strings");
          return nullptr;
        }
        arg.key = GetString(env, keyVal);
        const napi_valuetype type = TypeOf(env, valVal);
        if (arg.key.rfind("grpc.", 0) != 0) {
          // Not a C-core channel argument (e.g. a grpc-node-only option):
          // ignored, like any option the core does not know.
          continue;
        }
        if (type == napi_string) {
          arg.isString = true;
          arg.stringValue = GetString(env, valVal);
        } else if (type == napi_number) {
          double d = 0;
          napi_get_value_double(env, valVal, &d);
          if (d != static_cast<double>(static_cast<int32_t>(d)) ||
              d < -2147483648.0 || d > 2147483647.0) {
            continue;  // not an integer: cannot be expressed as a core arg
          }
          arg.intValue = static_cast<int>(d);
        } else {
          continue;  // neither string nor number: not a core argument
        }
        opts.args.push_back(std::move(arg));
      }
    }
    std::string error;
    auto channel = Channel::Create(GetString(env, args[0]), opts, &error);
    if (!channel) {
      napi_throw_error(env, nullptr, error.empty() ? "grpcChannelCreate failed" : error.c_str());
      return nullptr;
    }
    napi_value handle;
    napi_create_int64(env, RegisterChannel(std::move(channel)), &handle);
    return handle;
  });
}

napi_value ChannelGetState(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 2;
    napi_value args[2] = {nullptr, nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto channel = GetChannel(GetInt64(env, args[0]));
    bool tryConnect = argc >= 2 ? GetBool(env, args[1], false) : false;
    napi_value state;
    napi_create_int32(env, channel ? channel->GetState(tryConnect)
                                   : GRPC_CHANNEL_SHUTDOWN,
                      &state);
    return state;
  });
}

napi_value ChannelWatchState(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 3;
    napi_value args[3] = {nullptr, nullptr, nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto channel = GetChannel(GetInt64(env, args[0]));
    if (!channel) {
      napi_throw_error(env, nullptr, "grpcChannelWatchState: invalid channel handle");
      return nullptr;
    }
    int lastState = argc >= 2 ? static_cast<int>(GetInt64(env, args[1]))
                              : GRPC_CHANNEL_IDLE;
    if (lastState < GRPC_CHANNEL_IDLE || lastState > GRPC_CHANNEL_SHUTDOWN) {
      lastState = GRPC_CHANNEL_IDLE;
    }
    int64_t timeoutMs = argc >= 3 ? GetInt64(env, args[2]) : 0;
    return StartOp(env, ResultKind::STATE,
                   [channel, lastState, timeoutMs](OpCallback cb) {
                     return channel->WatchState(lastState, timeoutMs, std::move(cb));
                   });
  });
}

napi_value ChannelDestroy(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    std::shared_ptr<Channel> channel;
    {
      std::lock_guard<std::mutex> lock(g_mu);
      auto it = g_channels.find(GetInt64(env, args[0]));
      if (it != g_channels.end()) {
        channel = it->second;
        g_channels.erase(it);
      }
    }
    // Releases the connection now; in-flight calls keep their own references
    // to the channel stack and pending watches resolve with SHUTDOWN.
    if (channel) {
      channel->Close();
    }
    return nullptr;
  });
}

// ── Call APIs ───────────────────────────────────────────────────────────────

// grpcCallCreate(channelHandle, method, timeoutMs, metadataKeys, metadataValues,
//                host?, initialFlags?)
napi_value CallCreate(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 7;
    napi_value args[7] = {nullptr, nullptr, nullptr, nullptr, nullptr, nullptr, nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    if (argc < 5) {
      napi_throw_type_error(env, nullptr,
                            "grpcCallCreate: channelHandle, method, timeoutMs, metadataKeys, metadataValues are required");
      return nullptr;
    }
    auto channel = GetChannel(GetInt64(env, args[0]));
    if (!channel) {
      napi_throw_error(env, nullptr, "grpcCallCreate: invalid channel handle");
      return nullptr;
    }
    if (TypeOf(env, args[1]) != napi_string) {
      napi_throw_type_error(env, nullptr, "grpcCallCreate: method must be a string");
      return nullptr;
    }
    const int64_t timeoutMs = GetInt64(env, args[2]);
    MetadataMap md;
    const std::string error = ReadMetadata(env, args[3], args[4], &md);
    if (!error.empty()) {
      napi_throw_type_error(env, nullptr, ("grpcCallCreate: " + error).c_str());
      return nullptr;
    }
    std::string host;
    if (argc >= 6 && TypeOf(env, args[5]) == napi_string) {
      host = GetString(env, args[5]);
    }
    // GRPC_INITIAL_METADATA_* flags of the SEND_INITIAL_METADATA operation.
    uint32_t initialFlags = 0;
    if (argc >= 7 && TypeOf(env, args[6]) == napi_number) {
      const int64_t raw = GetInt64(env, args[6]);
      if (raw < 0 || raw > GRPC_INITIAL_METADATA_USED_MASK) {
        napi_throw_range_error(env, nullptr,
                               ("grpcCallCreate: initialFlags must be a GRPC_INITIAL_METADATA_* "
                                "bit mask (0x0 - 0x" +
                                std::to_string(GRPC_INITIAL_METADATA_USED_MASK) + ")")
                                   .c_str());
        return nullptr;
      }
      initialFlags = static_cast<uint32_t>(raw);
    }
    std::string createError;
    auto call = Call::Create(std::move(channel), GetString(env, args[1]),
                             timeoutMs, md, host, initialFlags, &createError);
    if (!call) {
      napi_throw_error(env, nullptr, ("grpcCallCreate: " + createError).c_str());
      return nullptr;
    }
    napi_value handle;
    napi_create_int64(env, RegisterCall(std::move(call)), &handle);
    return handle;
  });
}

napi_value CallRecvHeaders(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = RequireCall(GetInt64(env, args[0]), "grpcCallRecvHeaders");
    return StartOp(env, ResultKind::METADATA,
                   [call](OpCallback cb) { return call->StartRecvHeaders(std::move(cb)); });
  });
}

// grpcCallSend(callHandle, data: Uint8Array, closeAfter?: boolean)
napi_value CallSend(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 3;
    napi_value args[3] = {nullptr, nullptr, nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = RequireCall(GetInt64(env, args[0]), "grpcCallSend");
    const uint8_t* data = nullptr;
    size_t length = 0;
    if (argc < 2 || !GetBytes(env, args[1], &data, &length)) {
      napi_throw_type_error(env, nullptr, "grpcCallSend: data must be a Uint8Array");
      return nullptr;
    }
    const bool closeAfter = argc >= 3 ? GetBool(env, args[2], false) : false;
    // The bytes are copied by StartSend before this export returns, so the
    // JS typed array only needs to stay alive for the duration of the call.
    return StartOp(env, ResultKind::VOID,
                   [call, data, length, closeAfter](OpCallback cb) {
                     return call->StartSend(data, length, closeAfter, std::move(cb));
                   });
  });
}

napi_value CallHalfClose(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = RequireCall(GetInt64(env, args[0]), "grpcCallHalfClose");
    return StartOp(env, ResultKind::VOID,
                   [call](OpCallback cb) { return call->StartHalfClose(std::move(cb)); });
  });
}

napi_value CallRecv(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = RequireCall(GetInt64(env, args[0]), "grpcCallRecv");
    return StartOp(env, ResultKind::MESSAGE,
                   [call](OpCallback cb) { return call->StartRecv(std::move(cb)); });
  });
}

napi_value CallFinish(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = RequireCall(GetInt64(env, args[0]), "grpcCallFinish");
    // The handle stays registered until the status has been delivered, so
    // the TS facade can still read the auth context through it. The started
    // operation keeps the native call alive in the meantime; afterwards the
    // last reference goes away and the call is destroyed without being
    // cancelled (its final status has already been received).
    return StartOp(env, ResultKind::STATUS,
                   [call](OpCallback cb) { return call->StartFinish(std::move(cb)); },
                   [handle = GetInt64(env, args[0])]() { RemoveCall(handle); },
                   std::move(call));
  });
}

// grpcCallGetAuthContext(callHandle) → {keys, values} | null
napi_value CallGetAuthContext(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = GetCall(GetInt64(env, args[0]));
    MetadataMap md;
    if (!call || !call->GetAuthContext(&md) || md.empty()) {
      napi_value null;
      napi_get_null(env, &null);
      return null;
    }
    return MetadataToJs(env, md);
  });
}

napi_value CallCancel(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 3;
    napi_value args[3] = {nullptr, nullptr, nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = GetCall(GetInt64(env, args[0]));
    if (call) {
      int code = argc >= 2 ? static_cast<int>(GetInt64(env, args[1]))
                           : GRPC_STATUS_CANCELLED;
      if (code <= GRPC_STATUS_OK || code > GRPC_STATUS_UNAUTHENTICATED) {
        code = GRPC_STATUS_CANCELLED;
      }
      std::string details =
          argc >= 3 && TypeOf(env, args[2]) == napi_string
              ? GetString(env, args[2])
              : "Cancelled on client";
      call->Cancel(code, details);
    }
    return nullptr;
  });
}

}  // namespace

// Registers the gRPC C-core bridge functions on the "library" NAPI module
// (called from Init() in napi_init.cpp). Single .so, single gRPC core
// instance. Export names carry a "grpc" prefix.
void RegisterGrpcCoreNapi(napi_env env, napi_value exports) {
  // gRPC core refcounted init — once per process is enough; never shut down
  // (the library lives for the whole process lifetime).
  grpc_init();

  napi_property_descriptor desc[] = {
      {"grpcChannelCreate", nullptr, ChannelCreate, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcChannelGetState", nullptr, ChannelGetState, nullptr, nullptr,
       nullptr, napi_default, nullptr},
      {"grpcChannelWatchState", nullptr, ChannelWatchState, nullptr, nullptr,
       nullptr, napi_default, nullptr},
      {"grpcChannelDestroy", nullptr, ChannelDestroy, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcCallCreate", nullptr, CallCreate, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcCallRecvHeaders", nullptr, CallRecvHeaders, nullptr, nullptr,
       nullptr, napi_default, nullptr},
      {"grpcCallSend", nullptr, CallSend, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcCallHalfClose", nullptr, CallHalfClose, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcCallRecv", nullptr, CallRecv, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcCallFinish", nullptr, CallFinish, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcCallGetAuthContext", nullptr, CallGetAuthContext, nullptr, nullptr,
       nullptr, napi_default, nullptr},
      {"grpcCallCancel", nullptr, CallCancel, nullptr, nullptr, nullptr,
       napi_default, nullptr},
  };
  napi_define_properties(env, exports, sizeof(desc) / sizeof(desc[0]), desc);
}
