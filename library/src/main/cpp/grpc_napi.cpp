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
// gRPC C core. Registered onto the "library" module (liblibrary.so) via
// RegisterGrpcCoreNapi(), called from Init() in napi_init.cpp.
//
// Threading model: every blocking gRPC operation runs inside
// napi_async_work (libuv thread pool) and resolves a Promise on the JS
// thread. The JS thread never blocks on network I/O.

#include <napi/native_api.h>

#include <grpc/grpc.h>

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
                 (static_cast<uint8_t>(in[i + 1]) << 8);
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

// ── napi helpers ────────────────────────────────────────────────────────────

std::string GetString(napi_env env, napi_value v) {
  size_t len = 0;
  napi_get_value_string_utf8(env, v, nullptr, 0, &len);
  std::string s(len, '\0');
  napi_get_value_string_utf8(env, v, &s[0], len + 1, &len);
  return s;
}

int64_t GetInt64(napi_env env, napi_value v) {
  int64_t r = 0;
  napi_get_value_int64(env, v, &r);
  return r;
}

bool GetBool(napi_env env, napi_value v) {
  bool r = false;
  napi_get_value_bool(env, v, &r);
  return r;
}

bool HasProp(napi_env env, napi_value obj, const char* key) {
  bool has = false;
  napi_has_named_property(env, obj, key, &has);
  return has;
}

std::string GetStrProp(napi_env env, napi_value obj, const char* key) {
  if (!HasProp(env, obj, key)) return "";
  napi_value v;
  napi_get_named_property(env, obj, key, &v);
  napi_valuetype t;
  napi_typeof(env, v, &t);
  if (t != napi_string) return "";
  return GetString(env, v);
}

int GetIntProp(napi_env env, napi_value obj, const char* key, int def) {
  if (!HasProp(env, obj, key)) return def;
  napi_value v;
  napi_get_named_property(env, obj, key, &v);
  napi_valuetype t;
  napi_typeof(env, v, &t);
  if (t != napi_number) return def;
  int32_t r = def;
  napi_get_value_int32(env, v, &r);
  return r;
}

bool GetBoolProp(napi_env env, napi_value obj, const char* key, bool def) {
  if (!HasProp(env, obj, key)) return def;
  napi_value v;
  napi_get_named_property(env, obj, key, &v);
  napi_valuetype t;
  napi_typeof(env, v, &t);
  if (t != napi_boolean) return def;
  return GetBool(env, v);
}

// JS object {key: string} → MetadataMap (base64-decodes `-bin` values).
MetadataMap ObjectToMetadata(napi_env env, napi_value obj) {
  MetadataMap md;
  if (obj == nullptr) return md;
  napi_valuetype t;
  napi_typeof(env, obj, &t);
  if (t != napi_object) return md;
  napi_value names;
  napi_get_property_names(env, obj, &names);
  uint32_t len = 0;
  napi_get_array_length(env, names, &len);
  for (uint32_t i = 0; i < len; i++) {
    napi_value keyVal;
    napi_get_element(env, names, i, &keyVal);
    std::string key = GetString(env, keyVal);
    napi_value valVal;
    napi_get_property(env, obj, keyVal, &valVal);
    napi_typeof(env, valVal, &t);
    if (t == napi_string) {
      std::string value = GetString(env, valVal);
      if (EndsWith(key, "-bin")) {
        value = Base64Decode(value);
      }
      md.emplace_back(key, value);
    } else if (t == napi_object) {
      // Array of values (Metadata.toHttp2Headers produces string[]).
      bool isArray = false;
      napi_is_array(env, valVal, &isArray);
      if (!isArray) continue;
      uint32_t count = 0;
      napi_get_array_length(env, valVal, &count);
      for (uint32_t j = 0; j < count; j++) {
        napi_value elem;
        napi_get_element(env, valVal, j, &elem);
        napi_typeof(env, elem, &t);
        if (t != napi_string) continue;
        std::string value = GetString(env, elem);
        if (EndsWith(key, "-bin")) {
          value = Base64Decode(value);
        }
        md.emplace_back(key, value);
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
    std::string value = EndsWith(kv.first, "-bin")
                            ? Base64Encode(kv.second)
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

napi_value MakeError(napi_env env, const Status& s) {
  napi_value msg;
  std::string text =
      "gRPC error [" + std::to_string(s.code) + "]: " + s.details;
  napi_create_string_utf8(env, text.c_str(), text.size(), &msg);
  napi_value err;
  napi_create_error(env, nullptr, msg, &err);
  napi_value code;
  napi_create_int32(env, s.code, &code);
  napi_set_named_property(env, err, "code", code);
  napi_value details;
  napi_create_string_utf8(env, s.details.c_str(), s.details.size(), &details);
  napi_set_named_property(env, err, "details", details);
  return err;
}

void ThrowError(napi_env env, const std::string& msg) {
  napi_throw_error(env, nullptr, msg.c_str());
}

// ── Generic async work runner ───────────────────────────────────────────────

struct AsyncCtx {
  napi_async_work work = nullptr;
  napi_deferred deferred = nullptr;
  std::function<Status()> exec;
  std::function<napi_value(napi_env)> result;
  Status status;
};

void AsyncExecute(napi_env /*env*/, void* data) {
  auto* ctx = static_cast<AsyncCtx*>(data);
  ctx->status = ctx->exec();
}

void AsyncComplete(napi_env env, napi_status /*st*/, void* data) {
  auto* ctx = static_cast<AsyncCtx*>(data);
  if (ctx->status.ok()) {
    napi_value res = ctx->result ? ctx->result(env) : nullptr;
    if (res == nullptr) {
      napi_get_undefined(env, &res);
    }
    napi_resolve_deferred(env, ctx->deferred, res);
  } else {
    napi_reject_deferred(env, ctx->deferred, MakeError(env, ctx->status));
  }
  napi_delete_async_work(env, ctx->work);
  delete ctx;
}

// Runs exec on a worker thread; resolves with result(env) on the JS thread.
napi_value RunAsync(napi_env env, std::function<Status()> exec,
                    std::function<napi_value(napi_env)> result) {
  auto* ctx = new AsyncCtx();
  ctx->exec = std::move(exec);
  ctx->result = std::move(result);
  napi_value deferredPromise;
  napi_create_promise(env, &ctx->deferred, &deferredPromise);
  napi_value resource;
  napi_create_string_utf8(env, "grpc_napi", NAPI_AUTO_LENGTH, &resource);
  napi_create_async_work(env, nullptr, resource, AsyncExecute, AsyncComplete,
                         ctx, &ctx->work);
  napi_queue_async_work(env, ctx->work);
  return deferredPromise;
}

// ── Channel APIs ────────────────────────────────────────────────────────────

napi_value ChannelCreate(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value args[2];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  if (argc < 1) {
    ThrowError(env, "channelCreate: target required");
    return nullptr;
  }
  std::string target = GetString(env, args[0]);
  ChannelArgs opts;
  if (argc >= 2) {
    napi_valuetype t;
    napi_typeof(env, args[1], &t);
    if (t == napi_object) {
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
  }
  std::string error;
  auto channel = Channel::Create(target, opts, &error);
  if (!channel) {
    ThrowError(env, error);
    return nullptr;
  }
  napi_value handle;
  napi_create_int64(env, RegisterChannel(std::move(channel)), &handle);
  return handle;
}

napi_value ChannelGetState(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value args[2];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  auto channel = GetChannel(GetInt64(env, args[0]));
  bool tryConnect = argc >= 2 ? GetBool(env, args[1]) : false;
  napi_value state;
  napi_create_int32(env, channel ? channel->GetState(tryConnect)
                                 : GRPC_CHANNEL_SHUTDOWN,
                    &state);
  return state;
}

napi_value ChannelDestroy(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  int64_t h = GetInt64(env, args[0]);
  std::shared_ptr<Channel> channel;
  {
    std::lock_guard<std::mutex> lock(g_mu);
    auto it = g_channels.find(h);
    if (it != g_channels.end()) {
      channel = it->second;
      g_channels.erase(it);
    }
  }
  // channel destructor runs here (JS thread) — only destroys the channel
  // handle; in-flight calls keep it alive via shared_ptr.
  channel.reset();
  return nullptr;
}

// ── Call APIs ───────────────────────────────────────────────────────────────

napi_value CallCreate(napi_env env, napi_callback_info info) {
  size_t argc = 6;
  napi_value args[6];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  if (argc < 3) {
    ThrowError(env, "callCreate: channelHandle, method, timeoutMs required");
    return nullptr;
  }
  auto channel = GetChannel(GetInt64(env, args[0]));
  if (!channel) {
    ThrowError(env, "callCreate: invalid channel handle");
    return nullptr;
  }
  std::string method = GetString(env, args[1]);
  int64_t timeoutMs = GetInt64(env, args[2]);
  MetadataMap md;
  if (argc >= 4) {
    md = ObjectToMetadata(env, args[3]);
  }
  bool waitForReady = argc >= 5 ? GetBool(env, args[4]) : false;
  std::string host;
  if (argc >= 6) {
    napi_valuetype t;
    napi_typeof(env, args[5], &t);
    if (t == napi_string) {
      host = GetString(env, args[5]);
    }
  }
  auto call = std::make_shared<Call>(channel, method, timeoutMs, md,
                                     waitForReady, host);
  if (!call->valid()) {
    ThrowError(env, "callCreate: grpc_channel_create_call failed");
    return nullptr;
  }
  napi_value handle;
  napi_create_int64(env, RegisterCall(std::move(call)), &handle);
  return handle;
}

napi_value CallRecvHeaders(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  auto call = GetCall(GetInt64(env, args[0]));
  if (!call) {
    ThrowError(env, "callRecvHeaders: invalid call handle");
    return nullptr;
  }
  auto out = std::make_shared<MetadataMap>();
  return RunAsync(
      env, [call, out]() { return call->RecvHeaders(out.get()); },
      [out](napi_env env) { return MetadataToObject(env, *out); });
}

napi_value CallSend(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value args[2];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  auto call = GetCall(GetInt64(env, args[0]));
  if (!call) {
    ThrowError(env, "callSend: invalid call handle");
    return nullptr;
  }
  bool isTyped = false;
  napi_is_typedarray(env, args[1], &isTyped);
  if (!isTyped) {
    ThrowError(env, "callSend: data must be a Uint8Array");
    return nullptr;
  }
  napi_typedarray_type type;
  size_t length = 0;
  void* dataPtr = nullptr;
  napi_value arraybuffer;
  size_t offset = 0;
  napi_get_typedarray_info(env, args[1], &type, &length, &dataPtr, &arraybuffer,
                           &offset);
  auto bytes = std::make_shared<std::vector<uint8_t>>(
      static_cast<uint8_t*>(dataPtr), static_cast<uint8_t*>(dataPtr) + length);
  return RunAsync(
      env,
      [call, bytes]() {
        return call->Send(bytes->data(), bytes->size());
      },
      nullptr);
}

napi_value CallHalfClose(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  auto call = GetCall(GetInt64(env, args[0]));
  if (!call) {
    ThrowError(env, "callHalfClose: invalid call handle");
    return nullptr;
  }
  return RunAsync(env, [call]() { return call->HalfClose(); }, nullptr);
}

napi_value CallRecv(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  auto call = GetCall(GetInt64(env, args[0]));
  if (!call) {
    ThrowError(env, "callRecv: invalid call handle");
    return nullptr;
  }
  auto out = std::make_shared<std::vector<uint8_t>>();
  auto eof = std::make_shared<bool>(false);
  return RunAsync(
      env, [call, out, eof]() { return call->Recv(out.get(), eof.get()); },
      [out, eof](napi_env env) -> napi_value {
        if (*eof) {
          napi_value nullVal;
          napi_get_null(env, &nullVal);
          return nullVal;
        }
        napi_value arraybuffer;
        napi_create_arraybuffer(env, out->size(), nullptr, &arraybuffer);
        if (!out->empty()) {
          void* dest = nullptr;
          napi_get_arraybuffer_info(env, arraybuffer, &dest, nullptr);
          memcpy(dest, out->data(), out->size());
        }
        napi_value typed;
        napi_create_typedarray(env, napi_uint8_array, out->size(), arraybuffer,
                               0, &typed);
        return typed;
      });
}

napi_value CallFinish(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  int64_t h = GetInt64(env, args[0]);
  auto call = GetCall(h);
  if (!call) {
    ThrowError(env, "callFinish: invalid call handle");
    return nullptr;
  }
  auto code = std::make_shared<int>(0);
  auto details = std::make_shared<std::string>();
  auto trailing = std::make_shared<MetadataMap>();
  return RunAsync(
      env,
      [call, code, details, trailing, h]() {
        Status s = call->Finish(code.get(), details.get(), trailing.get());
        // The call is done — drop the registry entry so the Call object is
        // released (its destructor drains the private CQ).
        RemoveCall(h);
        return s;
      },
      [code, details, trailing](napi_env env) {
        napi_value obj;
        napi_create_object(env, &obj);
        napi_value c;
        napi_create_int32(env, *code, &c);
        napi_set_named_property(env, obj, "code", c);
        napi_value d;
        napi_create_string_utf8(env, details->c_str(), details->size(), &d);
        napi_set_named_property(env, obj, "details", d);
        napi_set_named_property(env, obj, "metadata",
                                MetadataToObject(env, *trailing));
        return obj;
      });
}

napi_value CallCancel(napi_env env, napi_callback_info info) {
  size_t argc = 3;
  napi_value args[3];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  auto call = GetCall(GetInt64(env, args[0]));
  if (call) {
    int code = argc >= 2 ? static_cast<int>(GetInt64(env, args[1]))
                         : GRPC_STATUS_CANCELLED;
    std::string details =
        argc >= 3 ? GetString(env, args[2]) : "Cancelled on client";
    call->Cancel(code, details);
  }
  return nullptr;
}

napi_value CallDestroy(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  RemoveCall(GetInt64(env, args[0]));
  return nullptr;
}

// ── Module registration ─────────────────────────────────────────────────────

}  // namespace

// Registers the v2 gRPC C-core bridge functions on the existing "library"
// NAPI module (called from Init() in napi_init.cpp). Single .so, single
// gRPC core instance. Export names carry a "grpc" prefix to avoid colliding
// with the legacy bridge (channelCreate/channelGetState/channelDestroy/
// callFinish have different signatures there).
void RegisterGrpcCoreNapi(napi_env env, napi_value exports) {
  // gRPC core refcounted init — once per process is enough; never shut down
  // (the library lives for the whole process lifetime).
  grpc_init();

  napi_property_descriptor desc[] = {
      {"grpcChannelCreate", nullptr, ChannelCreate, nullptr, nullptr, nullptr,
       napi_default, nullptr},
      {"grpcChannelGetState", nullptr, ChannelGetState, nullptr, nullptr,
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