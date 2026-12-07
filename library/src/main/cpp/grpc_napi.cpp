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

#include <napi/native_api.h>

#include <grpc/grpc.h>

#include <atomic>
#include <cstdint>
#include <cstring>
#include <functional>
#include <map>
#include <memory>
#include <mutex>
#include <string>
#include <vector>

#include "grpc_core.h"

namespace {

using grpc_ohos::Call;
using grpc_ohos::Channel;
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

std::shared_ptr<Channel> GetChannel(int64_t h) {
  std::lock_guard<std::mutex> lock(g_mu);
  auto it = g_channels.find(h);
  return it == g_channels.end() ? nullptr : it->second;
}

int64_t RegisterCall(std::shared_ptr<Call> c) {
  std::lock_guard<std::mutex> lock(g_mu);
  int64_t h = g_nextHandle++;
  g_calls[h] = std::move(c);
  return h;
}

std::shared_ptr<Call> GetCall(int64_t h) {
  std::lock_guard<std::mutex> lock(g_mu);
  auto it = g_calls.find(h);
  return it == g_calls.end() ? nullptr : it->second;
}

void RemoveCall(int64_t h) {
  std::lock_guard<std::mutex> lock(g_mu);
  g_calls.erase(h);
}

// ── base64 (for `-bin` metadata values) ─────────────────────────────────────

const char kBase64Chars[] =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

std::string Base64Encode(const std::string& in) {
  std::string out;
  out.reserve(((in.size() + 2) / 3) * 4);
  size_t i = 0;
  while (i + 2 < in.size()) {
    uint32_t n = (static_cast<uint8_t>(in[i]) << 16) |
                 (static_cast<uint8_t>(in[i + 1]) << 8) |
                 static_cast<uint8_t>(in[i + 2]);
    out.push_back(kBase64Chars[(n >> 18) & 63]);
    out.push_back(kBase64Chars[(n >> 12) & 63]);
    out.push_back(kBase64Chars[(n >> 6) & 63]);
    out.push_back(kBase64Chars[n & 63]);
    i += 3;
  }
  if (i + 1 == in.size()) {
    uint32_t n = static_cast<uint8_t>(in[i]) << 16;
    out.push_back(kBase64Chars[(n >> 18) & 63]);
    out.push_back(kBase64Chars[(n >> 12) & 63]);
    out.push_back('=');
    out.push_back('=');
  } else if (i + 2 == in.size()) {
    uint32_t n = (static_cast<uint8_t>(in[i]) << 16) |
                 static_cast<uint8_t>(in[i + 1]);
    out.push_back(kBase64Chars[(n >> 18) & 63]);
    out.push_back(kBase64Chars[(n >> 12) & 63]);
    out.push_back(kBase64Chars[(n >> 6) & 63]);
    out.push_back('=');
  }
  return out;
}

std::string Base64Decode(const std::string& in) {
  auto val = [](char c) -> int {
    if (c >= 'A' && c <= 'Z') return c - 'A';
    if (c >= 'a' && c <= 'z') return c - 'a' + 26;
    if (c >= '0' && c <= '9') return c - '0' + 52;
    if (c == '+') return 62;
    if (c == '/') return 63;
    return -1;
  };
  std::string out;
  int buf = 0, bits = 0;
  for (char c : in) {
    if (c == '=' || c == '\n' || c == '\r') continue;
    int v = val(c);
    if (v < 0) continue;
    buf = (buf << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push_back(static_cast<char>((buf >> bits) & 0xFF));
    }
  }
  return out;
}

bool EndsWith(const std::string& s, const std::string& suffix) {
  return s.size() >= suffix.size() &&
         s.compare(s.size() - suffix.size(), suffix.size(), suffix) == 0;
}

// ── napi value helpers (all defensive: wrong JS types fall back to defaults) ──

napi_valuetype TypeOf(napi_env env, napi_value v) {
  napi_valuetype t = napi_undefined;
  if (napi_typeof(env, v, &t) != napi_ok) {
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

std::string GetStrProp(napi_env env, napi_value obj, const char* key) {
  bool has = false;
  if (napi_has_named_property(env, obj, key, &has) != napi_ok || !has) {
    return "";
  }
  napi_value v;
  if (napi_get_named_property(env, obj, key, &v) != napi_ok ||
      TypeOf(env, v) != napi_string) {
    return "";
  }
  return GetString(env, v);
}

int GetIntProp(napi_env env, napi_value obj, const char* key, int def) {
  bool has = false;
  if (napi_has_named_property(env, obj, key, &has) != napi_ok || !has) {
    return def;
  }
  napi_value v;
  if (napi_get_named_property(env, obj, key, &v) != napi_ok ||
      TypeOf(env, v) != napi_number) {
    return def;
  }
  double d = def;
  napi_get_value_double(env, v, &d);
  if (d < -2147483648.0 || d > 2147483647.0) {
    return def;
  }
  return static_cast<int>(d);
}

bool GetBoolProp(napi_env env, napi_value obj, const char* key, bool def) {
  bool has = false;
  if (napi_has_named_property(env, obj, key, &has) != napi_ok || !has) {
    return def;
  }
  napi_value v;
  if (napi_get_named_property(env, obj, key, &v) != napi_ok) {
    return def;
  }
  return GetBool(env, v, def);
}

// JS object {key: string | string[]} → MetadataMap (base64-decodes `-bin`).
MetadataMap ObjectToMetadata(napi_env env, napi_value obj) {
  MetadataMap md;
  if (obj == nullptr || TypeOf(env, obj) != napi_object) {
    return md;
  }
  napi_value names;
  if (napi_get_property_names(env, obj, &names) != napi_ok ||
      TypeOf(env, names) != napi_object) {
    return md;
  }
  uint32_t len = 0;
  if (napi_get_array_length(env, names, &len) != napi_ok) {
    return md;
  }
  auto addValue = [&md, env](const std::string& key, napi_value valVal) {
    if (TypeOf(env, valVal) != napi_string) {
      return;
    }
    std::string value = GetString(env, valVal);
    if (EndsWith(key, "-bin")) {
      value = Base64Decode(value);
    }
    md.emplace_back(key, value);
  };
  for (uint32_t i = 0; i < len; i++) {
    napi_value keyVal;
    if (napi_get_element(env, names, i, &keyVal) != napi_ok) {
      continue;
    }
    std::string key = GetString(env, keyVal);
    if (key.empty()) {
      continue;
    }
    napi_value valVal;
    if (napi_get_property(env, obj, keyVal, &valVal) != napi_ok) {
      continue;
    }
    if (TypeOf(env, valVal) == napi_string) {
      addValue(key, valVal);
      continue;
    }
    bool isArray = false;
    if (napi_is_array(env, valVal, &isArray) != napi_ok || !isArray) {
      continue;
    }
    uint32_t count = 0;
    if (napi_get_array_length(env, valVal, &count) != napi_ok) {
      continue;
    }
    for (uint32_t j = 0; j < count; j++) {
      napi_value elem;
      if (napi_get_element(env, valVal, j, &elem) == napi_ok) {
        addValue(key, elem);
      }
    }
  }
  return md;
}

// MetadataMap → JS object (base64-encodes `-bin`, joins duplicate keys).
napi_value MetadataToObject(napi_env env, const MetadataMap& md) {
  napi_value obj;
  napi_create_object(env, &obj);
  std::map<std::string, std::string> joined;
  for (const auto& kv : md) {
    std::string value = EndsWith(kv.first, "-bin") ? Base64Encode(kv.second)
                                                   : kv.second;
    auto it = joined.find(kv.first);
    if (it == joined.end()) {
      joined[kv.first] = value;
    } else {
      it->second += ", " + value;
    }
  }
  for (const auto& kv : joined) {
    napi_value v;
    napi_create_string_utf8(env, kv.second.c_str(), kv.second.size(), &v);
    napi_set_named_property(env, obj, kv.first.c_str(), v);
  }
  return obj;
}

napi_value MakeError(napi_env env, int code, const std::string& details) {
  std::string text = "gRPC error [" + std::to_string(code) + "]: " + details;
  napi_value msg;
  napi_create_string_utf8(env, text.c_str(), text.size(), &msg);
  napi_value err;
  napi_create_error(env, nullptr, msg, &err);
  napi_value c;
  napi_create_int32(env, code, &c);
  napi_set_named_property(env, err, "code", c);
  napi_value d;
  napi_create_string_utf8(env, details.c_str(), details.size(), &d);
  napi_set_named_property(env, err, "details", d);
  return err;
}

napi_value MakeError(napi_env env, const Status& s) {
  return MakeError(env, s.code, s.details);
}

void ThrowError(napi_env env, const std::string& msg) {
  napi_throw_error(env, nullptr, msg.c_str());
}

// Runs an export body; converts any C++ exception into a JS error.
template <typename F>
napi_value Guard(napi_env env, F&& body) {
  try {
    return body();
  } catch (const std::exception& e) {
    ThrowError(env, std::string("gRPC native error: ") + e.what());
    return nullptr;
  } catch (...) {
    ThrowError(env, "gRPC native error: unknown exception");
    return nullptr;
  }
}

// ── Promise settlement for one gRPC operation ───────────────────────────────

enum class ResultKind { VOID, METADATA, MESSAGE, STATUS, STATE };

struct OpCtx {
  napi_env env = nullptr;
  napi_deferred deferred = nullptr;
  napi_threadsafe_function tsfn = nullptr;
  ResultKind kind = ResultKind::VOID;
  OpResult result;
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
      return MetadataToObject(env, r.metadata);
    case ResultKind::MESSAGE: {
      if (r.eof) {
        napi_get_null(env, &res);
        return res;
      }
      napi_value arraybuffer;
      void* abData = nullptr;
      if (r.message.empty()) {
        napi_create_arraybuffer(env, 0, &abData, &arraybuffer);
      } else {
        napi_create_arraybuffer(env, r.message.size(), &abData, &arraybuffer);
        if (abData != nullptr) {
          memcpy(abData, r.message.data(), r.message.size());
        }
      }
      napi_value typed;
      napi_create_typedarray(env, napi_uint8_array, r.message.size(),
                             arraybuffer, 0, &typed);
      return typed;
    }
    case ResultKind::STATUS: {
      napi_create_object(env, &res);
      napi_value c;
      napi_create_int32(env, r.code, &c);
      napi_set_named_property(env, res, "code", c);
      napi_value d;
      napi_create_string_utf8(env, r.details.c_str(), r.details.size(), &d);
      napi_set_named_property(env, res, "details", d);
      napi_set_named_property(env, res, "metadata",
                              MetadataToObject(env, r.metadata));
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
    Settle(env, ctx);
  }
  // Releasing from inside the JS callback is the documented way to free a
  // single-shot thread-safe function.
  napi_release_threadsafe_function(ctx->tsfn, napi_tsfn_release);
  ctx->tsfn = nullptr;
  delete ctx;
}

// Completion thread (or the JS thread for inline results). Invoked exactly
// once per operation.
void Deliver(OpCtx* ctx, const OpResult& r) {
  std::lock_guard<std::mutex> lock(ctx->mu);
  ctx->result = r;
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
                   const std::function<bool(const OpCallback&)>& starter) {
  auto* ctx = new OpCtx();
  ctx->env = env;
  ctx->kind = kind;
  napi_value promise;
  napi_create_promise(env, &ctx->deferred, &promise);

  napi_value name;
  napi_create_string_utf8(env, "grpcOp", NAPI_AUTO_LENGTH, &name);
  napi_status st = napi_create_threadsafe_function(
      env, nullptr, nullptr, name, 0, 1, nullptr, nullptr, ctx, CallJs, &ctx->tsfn);
  if (st != napi_ok) {
    napi_reject_deferred(env, ctx->deferred,
                         MakeError(env, GRPC_STATUS_INTERNAL,
                                   "Failed to create thread-safe function"));
    delete ctx;
    return promise;
  }

  bool starterFinished = false;
  std::string starterError;
  try {
    starterFinished =
        starter([ctx](const OpResult& r) { Deliver(ctx, r); });
  } catch (const std::exception& e) {
    starterError = e.what();
  } catch (...) {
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
    settleHere = starterError.empty() && ctx->done && !ctx->queued;
  }
  if (queued) {
    return promise;  // CallJs() settles it and frees the context
  }
  if (!starterError.empty()) {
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
      ThrowError(env, "grpcChannelCreate: target (string) is required");
      return nullptr;
    }
    ChannelArgs opts;
    if (argc >= 2 && TypeOf(env, args[1]) == napi_object) {
      napi_value o = args[1];
      opts.secure = GetBoolProp(env, o, "secure", false);
      opts.pemRootCerts = GetStrProp(env, o, "pemRootCerts");
      opts.pemPrivateKey = GetStrProp(env, o, "pemPrivateKey");
      opts.pemCertChain = GetStrProp(env, o, "pemCertChain");
      opts.maxReceiveMessageSize =
          GetIntProp(env, o, "maxReceiveMessageSize", -1);
      opts.maxSendMessageSize = GetIntProp(env, o, "maxSendMessageSize", -1);
      opts.userAgent = GetStrProp(env, o, "userAgent");
      opts.defaultAuthority = GetStrProp(env, o, "defaultAuthority");
      opts.sslTargetNameOverride = GetStrProp(env, o, "sslTargetNameOverride");
      opts.keepaliveTimeMs = GetIntProp(env, o, "keepaliveTimeMs", 0);
      opts.keepaliveTimeoutMs = GetIntProp(env, o, "keepaliveTimeoutMs", 0);
      opts.keepalivePermitWithoutCalls =
          GetBoolProp(env, o, "keepalivePermitWithoutCalls", false) ? 1 : 0;
      opts.maxConcurrentStreams = GetIntProp(env, o, "maxConcurrentStreams", 0);
      opts.initialReconnectBackoffMs =
          GetIntProp(env, o, "initialReconnectBackoffMs", 0);
      opts.maxReconnectBackoffMs =
          GetIntProp(env, o, "maxReconnectBackoffMs", 0);
      opts.clientIdleTimeoutMs = GetIntProp(env, o, "clientIdleTimeoutMs", 0);
    }
    std::string error;
    auto channel = Channel::Create(GetString(env, args[0]), opts, &error);
    if (!channel) {
      ThrowError(env, error.empty() ? "grpcChannelCreate failed" : error);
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
      ThrowError(env, "grpcChannelWatchState: invalid channel handle");
      return nullptr;
    }
    int lastState = argc >= 2 ? static_cast<int>(GetInt64(env, args[1]))
                              : GRPC_CHANNEL_IDLE;
    if (lastState < GRPC_CHANNEL_IDLE || lastState > GRPC_CHANNEL_SHUTDOWN) {
      lastState = GRPC_CHANNEL_IDLE;
    }
    int64_t timeoutMs = argc >= 3 ? GetInt64(env, args[2]) : 0;
    return StartOp(env, ResultKind::STATE,
                   [channel, lastState, timeoutMs](const OpCallback& cb) {
                     return channel->WatchState(lastState, timeoutMs, cb);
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

napi_value CallCreate(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 6;
    napi_value args[6] = {nullptr, nullptr, nullptr, nullptr, nullptr, nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    if (argc < 3) {
      ThrowError(env,
                 "grpcCallCreate: channelHandle, method, timeoutMs required");
      return nullptr;
    }
    auto channel = GetChannel(GetInt64(env, args[0]));
    if (!channel) {
      ThrowError(env, "grpcCallCreate: invalid channel handle");
      return nullptr;
    }
    if (TypeOf(env, args[1]) != napi_string) {
      ThrowError(env, "grpcCallCreate: method must be a string");
      return nullptr;
    }
    int64_t timeoutMs = GetInt64(env, args[2]);
    MetadataMap md;
    if (argc >= 4) {
      md = ObjectToMetadata(env, args[3]);
    }
    bool waitForReady = argc >= 5 ? GetBool(env, args[4], false) : false;
    std::string host;
    if (argc >= 6 && TypeOf(env, args[5]) == napi_string) {
      host = GetString(env, args[5]);
    }
    std::string error;
    auto call = Call::Create(std::move(channel), GetString(env, args[1]),
                             timeoutMs, md, waitForReady, host, &error);
    if (!call) {
      ThrowError(env, "grpcCallCreate: " + error);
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
    auto call = GetCall(GetInt64(env, args[0]));
    if (!call) {
      ThrowError(env, "grpcCallRecvHeaders: invalid call handle");
      return nullptr;
    }
    return StartOp(env, ResultKind::METADATA,
                   [call](const OpCallback& cb) { return call->StartRecvHeaders(cb); });
  });
}

napi_value CallSend(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 2;
    napi_value args[2] = {nullptr, nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = GetCall(GetInt64(env, args[0]));
    if (!call) {
      ThrowError(env, "grpcCallSend: invalid call handle");
      return nullptr;
    }
    if (argc < 2) {
      ThrowError(env, "grpcCallSend: data (Uint8Array) is required");
      return nullptr;
    }
    bool isTyped = false;
    napi_is_typedarray(env, args[1], &isTyped);
    napi_typedarray_type type = napi_uint8_array;
    size_t length = 0;
    void* dataPtr = nullptr;
    if (isTyped) {
      napi_value arraybuffer;
      size_t offset = 0;
      napi_get_typedarray_info(env, args[1], &type, &length, &dataPtr,
                               &arraybuffer, &offset);
    }
    if (!isTyped || type != napi_uint8_array) {
      ThrowError(env, "grpcCallSend: data must be a Uint8Array");
      return nullptr;
    }
    // Copy on the JS thread: the caller may reuse the buffer right away.
    std::vector<uint8_t> bytes(
        static_cast<const uint8_t*>(dataPtr),
        static_cast<const uint8_t*>(dataPtr) + length);
    return StartOp(env, ResultKind::VOID,
                   [call, bytes](const OpCallback& cb) {
                     return call->StartSend(bytes.data(), bytes.size(), cb);
                   });
  });
}

napi_value CallHalfClose(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = GetCall(GetInt64(env, args[0]));
    if (!call) {
      ThrowError(env, "grpcCallHalfClose: invalid call handle");
      return nullptr;
    }
    return StartOp(env, ResultKind::VOID,
                   [call](const OpCallback& cb) { return call->StartHalfClose(cb); });
  });
}

napi_value CallRecv(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    auto call = GetCall(GetInt64(env, args[0]));
    if (!call) {
      ThrowError(env, "grpcCallRecv: invalid call handle");
      return nullptr;
    }
    return StartOp(env, ResultKind::MESSAGE,
                   [call](const OpCallback& cb) { return call->StartRecv(cb); });
  });
}

napi_value CallFinish(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    int64_t h = GetInt64(env, args[0]);
    auto call = GetCall(h);
    if (!call) {
      ThrowError(env, "grpcCallFinish: invalid call handle");
      return nullptr;
    }
    // The call is done as far as the JS side is concerned: drop the registry
    // entry now. The native call stays alive (via the pending FINISH op)
    // until the final status has been received.
    RemoveCall(h);
    return StartOp(env, ResultKind::STATUS,
                   [call](const OpCallback& cb) { return call->StartFinish(cb); });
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

napi_value CallDestroy(napi_env env, napi_callback_info info) {
  return Guard(env, [&]() -> napi_value {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
    // Just drops the JS-side reference; pending ops keep the call alive and
    // its destructor cancels the RPC once they have completed.
    RemoveCall(GetInt64(env, args[0]));
    return nullptr;
  });
}

}  // namespace

// Registers the gRPC C-core bridge functions on the existing "library" NAPI
// module (called from Init() in napi_init.cpp). Single .so, single gRPC core
// instance. Export names carry a "grpc" prefix to avoid colliding with the
// legacy bridge (channelCreate/channelGetState/channelDestroy/callFinish have
// different signatures there).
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
      {"grpcCallCancel", nullptr, CallCancel, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcCallDestroy", nullptr, CallDestroy, nullptr, nullptr, nullptr,
       napi_default, nullptr},
  };
  napi_define_properties(env, exports, sizeof(desc) / sizeof(desc[0]), desc);
}
