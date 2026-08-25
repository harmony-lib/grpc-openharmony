#ifndef GRPC_HARMONY_NAPI_BRIDGE_H
#define GRPC_HARMONY_NAPI_BRIDGE_H

#include "napi/native_api.h"

// ---------------------------------------------------------------------------
// NAPI bridge – registers all gRPC wrapper functions on the exports object
// ---------------------------------------------------------------------------

// ── Channel ───────────────────────────────────────────────────────────────
napi_value Napi_ChannelCreate(napi_env env, napi_callback_info info);
napi_value Napi_ChannelGetState(napi_env env, napi_callback_info info);
napi_value Napi_ChannelWaitForStateChange(napi_env env, napi_callback_info info);
napi_value Napi_ChannelDestroy(napi_env env, napi_callback_info info);

// ── Client ────────────────────────────────────────────────────────────────
napi_value Napi_ClientCreate(napi_env env, napi_callback_info info);
napi_value Napi_ClientUnaryCall(napi_env env, napi_callback_info info);
napi_value Napi_ClientCreateStream(napi_env env, napi_callback_info info);
napi_value Napi_ClientShutdown(napi_env env, napi_callback_info info);

// ── Call (streaming) ──────────────────────────────────────────────────────
napi_value Napi_CallSendMessage(napi_env env, napi_callback_info info);
napi_value Napi_CallRecvMessage(napi_env env, napi_callback_info info);
napi_value Napi_CallSendClose(napi_env env, napi_callback_info info);
napi_value Napi_CallFinish(napi_env env, napi_callback_info info);

// ── Metadata ──────────────────────────────────────────────────────────────
napi_value Napi_MetadataCreate(napi_env env, napi_callback_info info);
napi_value Napi_MetadataAdd(napi_env env, napi_callback_info info);
napi_value Napi_MetadataGet(napi_env env, napi_callback_info info);
napi_value Napi_MetadataGetAll(napi_env env, napi_callback_info info);
napi_value Napi_MetadataRemove(napi_env env, napi_callback_info info);
napi_value Napi_MetadataToMap(napi_env env, napi_callback_info info);

// ── Credentials ───────────────────────────────────────────────────────────
napi_value Napi_CredsInsecure(napi_env env, napi_callback_info info);
napi_value Napi_CredsSsl(napi_env env, napi_callback_info info);

// ── Interceptor ───────────────────────────────────────────────────────────
napi_value Napi_InterceptorCreate(napi_env env, napi_callback_info info);

// ── Legacy unary helper (backward compat) ─────────────────────────────────
napi_value Napi_GrpcUnaryCall(napi_env env, napi_callback_info info);

#endif // GRPC_HARMONY_NAPI_BRIDGE_H
