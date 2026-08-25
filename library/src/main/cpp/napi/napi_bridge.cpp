/**
 * @file napi_bridge.cpp
 * @brief NAPI 桥接层实现，将 C++ gRPC 核心库暴露为 ArkTS 可调用的原生函数
 *
 * 本文件是 C++ 与 ArkTS 之间的桥梁，负责：
 * 1. 管理 C++ 对象的句柄注册表（handle → shared_ptr/unique_ptr 映射）
 * 2. 提供 NAPI 类型转换辅助函数（string、int、bool、bytes、metadata）
 * 3. 实现异步一元调用和流式接收（通过 napi_async_work 在 libuv 线程池执行）
 * 4. 注册所有导出的原生函数到模块
 */

#include "napi_bridge.h"

#include "napi/native_api.h"
#include "../core/grpc_client.h"
#include "../core/grpc_channel.h"
#include "../core/grpc_call.h"
#include "../core/grpc_stream.h"
#include "../core/grpc_metadata.h"
#include "../core/grpc_credentials.h"
#include "../core/grpc_interceptor.h"

#include <grpc/grpc.h>
#include <grpc/slice.h>
#include <grpc/byte_buffer.h>
#include <grpc/byte_buffer_reader.h>
#include <grpc/support/time.h>

#include <string>
#include <vector>
#include <cstring>
#include <memory>
#include <map>
#include <mutex>

// ===========================================================================
// 内部句柄注册表 — 将整数 ID 映射到 C++ 对象
//
// 使用全局 map 存储各类对象的句柄，ArkTS 侧通过整数句柄引用 C++ 对象，
// 避免直接暴露 C++ 指针。所有访问通过 g_handleMu 互斥锁保护线程安全。
// ===========================================================================

static std::mutex g_handleMu;
static int64_t g_nextHandle = 1;  // 句柄计数器，从 1 开始（0 保留给 insecure 凭证）
static std::map<int64_t, std::shared_ptr<grpc_harmony::GrpcClient>>  g_clients;      // 客户端实例
static std::map<int64_t, std::shared_ptr<grpc_harmony::GrpcChannel>> g_channels;     // 通道实例
static std::map<int64_t, std::unique_ptr<grpc_harmony::GrpcCall>>    g_calls;        // 调用实例
static std::map<int64_t, std::unique_ptr<grpc_harmony::GrpcStream>>  g_streams;      // 流实例
static std::map<int64_t, grpc_harmony::Metadata>                     g_metadata;     // 元数据实例
static std::map<int64_t, std::shared_ptr<grpc_harmony::Interceptor>> g_interceptors; // 拦截器实例

/**
 * @brief 分配下一个可用的句柄 ID
 */
static int64_t nextHandle() {
    return g_nextHandle++;
}

// ===========================================================================
// NAPI 类型转换辅助函数
// ===========================================================================

/**
 * @brief 从 NAPI 字符串值提取 std::string
 *
 * @param env NAPI 环境
 * @param val NAPI 字符串值
 * @return 对应的 C++ 字符串
 */
static std::string napiGetString(napi_env env, napi_value val) {
    size_t len = 0;
    napi_get_value_string_utf8(env, val, nullptr, 0, &len);
    std::vector<char> buf(len + 1, '\0');
    napi_get_value_string_utf8(env, val, buf.data(), len + 1, &len);
    return std::string(buf.data(), len);
}

/**
 * @brief 从 NAPI 值提取 int32，失败时返回默认值
 */
static int32_t napiGetInt32(napi_env env, napi_value val, int32_t def = 0) {
    int32_t result = def;
    napi_get_value_int32(env, val, &result);
    return result;
}

/**
 * @brief 从 NAPI 值提取 bool，失败时返回默认值
 */
static bool napiGetBool(napi_env env, napi_value val, bool def = false) {
    bool result = def;
    napi_get_value_bool(env, val, &result);
    return result;
}

/**
 * @brief 从 NAPI Uint8Array 提取字节数据
 *
 * @param env NAPI 环境
 * @param val NAPI TypedArray 值（Uint8Array）
 * @return 字节向量
 */
static std::vector<uint8_t> napiGetBytes(napi_env env, napi_value val) {
    void *data = nullptr;
    size_t len = 0;
    napi_typedarray_type type;
    napi_value buf;
    size_t offset = 0;
    napi_get_typedarray_info(env, val, &type, &len, &data, &buf, &offset);
    return std::vector<uint8_t>(static_cast<uint8_t *>(data),
                                static_cast<uint8_t *>(data) + len);
}

/**
 * @brief 将字节向量创建为 NAPI Uint8Array
 *
 * @param env  NAPI 环境
 * @param data 字节数据
 * @return NAPI Uint8Array 值
 */
static napi_value napiCreateBytes(napi_env env, const std::vector<uint8_t> &data) {
    napi_value arrayBuffer;
    void *bufData = nullptr;
    napi_create_arraybuffer(env, data.size(), &bufData, &arrayBuffer);
    if (!data.empty()) {
        std::memcpy(bufData, data.data(), data.size());
    }
    napi_value uint8Array;
    napi_create_typedarray(env, napi_uint8_array, data.size(), arrayBuffer, 0, &uint8Array);
    return uint8Array;
}

/**
 * @brief 创建 NAPI int64 值
 */
static napi_value napiCreateInt64(napi_env env, int64_t val) {
    napi_value result;
    napi_create_int64(env, val, &result);
    return result;
}

/**
 * @brief 从 NAPI 值提取 int64
 */
static int64_t napiGetInt64(napi_env env, napi_value val) {
    int64_t result = 0;
    napi_get_value_int64(env, val, &result);
    return result;
}

/**
 * @brief 将 JS 对象解析为 Metadata
 *
 * 遍历 JS 对象的所有属性，将键值对添加到 Metadata 中。
 *
 * @param env   NAPI 环境
 * @param jsObj JS 对象 { key: value, ... }
 * @return 解析后的 Metadata 对象
 */
static grpc_harmony::Metadata parseMetadataFromJs(napi_env env, napi_value jsObj) {
    grpc_harmony::Metadata md;
    if (!jsObj) return md;

    napi_value keys;
    napi_get_property_names(env, jsObj, &keys);
    uint32_t keyCount = 0;
    napi_get_array_length(env, keys, &keyCount);
    for (uint32_t i = 0; i < keyCount; ++i) {
        napi_value key, val;
        napi_get_element(env, keys, i, &key);
        napi_get_property(env, jsObj, key, &val);
        md.add(napiGetString(env, key), napiGetString(env, val));
    }
    return md;
}

/**
 * @brief 将 Metadata 转换为 JS 对象
 *
 * @param env NAPI 环境
 * @param md  Metadata 对象
 * @return JS 对象 { key: value, ... }
 */
static napi_value metadataToJsObject(napi_env env, const grpc_harmony::Metadata &md) {
    napi_value obj;
    napi_create_object(env, &obj);
    for (const auto &entry : md.entries()) {
        napi_value key, val;
        napi_create_string_utf8(env, entry.first.c_str(), entry.first.size(), &key);
        napi_create_string_utf8(env, entry.second.c_str(), entry.second.size(), &val);
        napi_set_property(env, obj, key, val);
    }
    return obj;
}

// ===========================================================================
// 异步一元调用上下文
// ===========================================================================

/**
 * @brief 异步一元调用的工作上下文
 *
 * 在 napi_async_work 的 execute 回调中填充响应数据，
 * 在 complete 回调中将结果 resolve/reject 到 JS Promise。
 */
struct AsyncUnaryCtx {
    int64_t clientHandle;           // 客户端句柄
    std::string method;             // 方法路径
    std::vector<uint8_t> requestBytes;  // 请求数据
    grpc_harmony::CallOptions opts;     // 调用选项

    // 调用结果
    std::vector<uint8_t> responseBytes; // 响应数据
    grpc_harmony::Status status;        // 调用状态
    grpc_harmony::Metadata trailingMd;  // 尾部元数据

    napi_async_work work{nullptr};
    napi_deferred deferred{nullptr};
};

/**
 * @brief 异步一元调用的执行回调（在 libuv 线程池中运行）
 *
 * 通过句柄查找客户端对象，执行实际的 gRPC 一元调用。
 */
static void ExecuteAsyncUnary(napi_env /*env*/, void *data) {
    auto *ctx = static_cast<AsyncUnaryCtx *>(data);
    std::lock_guard<std::mutex> lock(g_handleMu);
    auto it = g_clients.find(ctx->clientHandle);
    if (it == g_clients.end()) {
        ctx->status = grpc_harmony::Status(grpc_harmony::StatusCode::INTERNAL, "Invalid client handle");
        return;
    }
    ctx->responseBytes = it->second->unaryCall(
        ctx->method, ctx->requestBytes, &ctx->status, ctx->opts, &ctx->trailingMd);
}

/**
 * @brief 异步一元调用的完成回调（在 JS 主线程中运行）
 *
 * 根据调用结果 resolve 或 reject Promise。
 */
static void CompleteAsyncUnary(napi_env env, napi_status /*status*/, void *data) {
    auto *ctx = static_cast<AsyncUnaryCtx *>(data);

    if (ctx->status.ok()) {
        napi_resolve_deferred(env, ctx->deferred, napiCreateBytes(env, ctx->responseBytes));
    } else {
        napi_value errMsg;
        std::string msg = "gRPC error [" +
            std::to_string(static_cast<int>(ctx->status.code())) + "]: " +
            ctx->status.details();
        napi_create_string_utf8(env, msg.c_str(), msg.size(), &errMsg);
        napi_value error;
        napi_create_error(env, nullptr, errMsg, &error);
        napi_reject_deferred(env, ctx->deferred, error);
    }

    napi_delete_async_work(env, ctx->work);
    delete ctx;
}

// ===========================================================================
// 异步流式接收上下文
// ===========================================================================

/**
 * @brief 异步流式接收的工作上下文
 *
 * 在后台线程中执行 readMessage，完成后在 JS 线程中 resolve/reject。
 */
struct AsyncStreamRecvCtx {
    int64_t streamHandle;              // 流句柄
    std::vector<uint8_t> message;      // 接收到的消息
    bool gotMessage{false};            // 是否收到消息（false 表示 EOF）
    grpc_harmony::Status status;       // 操作状态

    napi_async_work work{nullptr};
    napi_deferred deferred{nullptr};
};

/**
 * @brief 异步流式接收的执行回调（在 libuv 线程池中运行）
 */
static void ExecuteAsyncStreamRecv(napi_env /*env*/, void *data) {
    auto *ctx = static_cast<AsyncStreamRecvCtx *>(data);
    std::lock_guard<std::mutex> lock(g_handleMu);
    auto it = g_streams.find(ctx->streamHandle);
    if (it == g_streams.end()) {
        ctx->status = grpc_harmony::Status(grpc_harmony::StatusCode::INTERNAL, "Invalid stream handle");
        return;
    }
    ctx->status = it->second->readMessage(ctx->message, &ctx->gotMessage);
}

/**
 * @brief 异步流式接收的完成回调（在 JS 线程中运行）
 *
 * 根据是否收到消息 resolve/reject Promise。
 */
static void CompleteAsyncStreamRecv(napi_env env, napi_status /*status*/, void *data) {
    auto *ctx = static_cast<AsyncStreamRecvCtx *>(data);

    if (ctx->status.ok()) {
        if (ctx->gotMessage) {
            napi_resolve_deferred(env, ctx->deferred, napiCreateBytes(env, ctx->message));
        } else {
            // EOF – resolve with null
            napi_value nullVal;
            napi_get_null(env, &nullVal);
            napi_resolve_deferred(env, ctx->deferred, nullVal);
        }
    } else {
        napi_value errMsg;
        std::string msg = "Stream recv error: " + ctx->status.details();
        napi_create_string_utf8(env, msg.c_str(), msg.size(), &errMsg);
        napi_value error;
        napi_create_error(env, nullptr, errMsg, &error);
        napi_reject_deferred(env, ctx->deferred, error);
    }

    napi_delete_async_work(env, ctx->work);
    delete ctx;
}

// ===========================================================================
// Channel — 通道管理 NAPI 函数
// ===========================================================================

/**
 * @brief NAPI: 创建 gRPC 通道
 *
 * JS 签名: channelCreate(target: string, credsHandle: number, options?: object): number
 *
 * @param args[0] 目标地址字符串
 * @param args[1] 凭证句柄（0=不安全，1=SSL）
 * @param args[2] 可选的通道选项对象
 * @return 通道句柄（int64）
 */
napi_value Napi_ChannelCreate(napi_env env, napi_callback_info info) {
    size_t argc = 3;
    napi_value args[3] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    std::string target = napiGetString(env, args[0]);
    int64_t credsHandle = napiGetInt64(env, args[1]);

    grpc_harmony::ChannelOptions opts;
    if (argc > 2 && args[2]) {
        // Parse options object (simplified)
        napi_value timeoutVal;
        napi_get_named_property(env, args[2], "defaultTimeoutMs", &timeoutVal);
        if (timeoutVal) opts.defaultTimeoutMs = napiGetInt32(env, timeoutVal, 10000);
    }

    // For now, default to insecure credentials
    auto channel = grpc_harmony::GrpcChannel::Create(
        target, grpc_harmony::ChannelCredentials::Insecure(), opts);

    int64_t handle;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        handle = nextHandle();
        g_channels[handle] = channel;
    }

    return napiCreateInt64(env, handle);
}

/**
 * @brief NAPI: 获取通道连接状态
 *
 * JS 签名: channelGetState(handle: number, tryConnect: boolean): number
 *
 * @param args[0] 通道句柄
 * @param args[1] 是否尝试连接
 * @return 连接状态枚举值（int32）
 */
napi_value Napi_ChannelGetState(napi_env env, napi_callback_info info) {
    size_t argc = 2;
    napi_value args[2] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    bool tryConnect = napiGetBool(env, args[1], false);

    grpc_connectivity_state state = GRPC_CHANNEL_IDLE;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_channels.find(handle);
        if (it != g_channels.end()) {
            state = it->second->getState(tryConnect);
        }
    }

    napi_value result;
    napi_create_int32(env, static_cast<int32_t>(state), &result);
    return result;
}

/**
 * @brief NAPI: 等待通道连接状态变化
 *
 * JS 签名: channelWaitForStateChange(handle: number, lastState: number, timeoutMs: number): number
 *
 * @param args[0] 通道句柄
 * @param args[1] 上次观察到的状态
 * @param args[2] 超时时间（毫秒）
 * @return 新的连接状态
 */
napi_value Napi_ChannelWaitForStateChange(napi_env env, napi_callback_info info) {
    size_t argc = 3;
    napi_value args[3] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    int32_t lastState = napiGetInt32(env, args[1]);
    int32_t timeoutMs = napiGetInt32(env, args[2], 5000);

    grpc_connectivity_state newState;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_channels.find(handle);
        if (it != g_channels.end()) {
            newState = it->second->waitForStateChange(
                static_cast<grpc_connectivity_state>(lastState), timeoutMs);
        } else {
            newState = GRPC_CHANNEL_SHUTDOWN;
        }
    }

    napi_value result;
    napi_create_int32(env, static_cast<int32_t>(newState), &result);
    return result;
}

/**
 * @brief NAPI: 销毁通道并释放资源
 *
 * JS 签名: channelDestroy(handle: number): void
 */
napi_value Napi_ChannelDestroy(napi_env env, napi_callback_info info) {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    std::lock_guard<std::mutex> lock(g_handleMu);
    g_channels.erase(handle);

    napi_value undefined;
    napi_get_undefined(env, &undefined);
    return undefined;
}

// ===========================================================================
// Client — 客户端管理 NAPI 函数
// ===========================================================================

/**
 * @brief NAPI: 创建 gRPC 客户端
 *
 * JS 签名: clientCreate(target: string, options?: { credentials?: string, defaultTimeoutMs?: number }): number
 *
 * 解析 options 中的凭证类型（"ssl"/"insecure"）和超时配置，
 * 通过 Builder 模式构建客户端实例。
 *
 * @param args[0] 目标地址
 * @param args[1] 可选配置对象
 * @return 客户端句柄（int64）
 */
napi_value Napi_ClientCreate(napi_env env, napi_callback_info info) {
    // Args: target: string, options?: { credentials?: string, defaultTimeoutMs?: number }
    size_t argc = 2;
    napi_value args[2] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    std::string target = napiGetString(env, args[0]);

    grpc_harmony::GrpcClient::Builder builder(target);

    if (argc > 1 && args[1]) {
        // Parse credentials type
        napi_value credsVal;
        napi_get_named_property(env, args[1], "credentials", &credsVal);
        if (credsVal) {
            std::string credsType = napiGetString(env, credsVal);
            if (credsType == "ssl") {
                grpc_harmony::SslOptions sslOpts;
                napi_value rootCertVal, privateKeyVal, certChainVal;
                napi_get_named_property(env, args[1], "pemRootCerts", &rootCertVal);
                napi_get_named_property(env, args[1], "pemPrivateKey", &privateKeyVal);
                napi_get_named_property(env, args[1], "pemCertChain", &certChainVal);
                if (rootCertVal) sslOpts.pemRootCerts = napiGetString(env, rootCertVal);
                if (privateKeyVal) sslOpts.pemPrivateKey = napiGetString(env, privateKeyVal);
                if (certChainVal) sslOpts.pemCertChain = napiGetString(env, certChainVal);
                builder.withCredentials(grpc_harmony::ChannelCredentials::Ssl(sslOpts));
            }
            // "insecure" is the default
        }

        napi_value timeoutVal;
        napi_get_named_property(env, args[1], "defaultTimeoutMs", &timeoutVal);
        if (timeoutVal) {
            builder.withDefaultTimeout(napiGetInt32(env, timeoutVal, 10000));
        }
    }

    auto client = builder.build();

    int64_t handle;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        handle = nextHandle();
        g_clients[handle] = client;
    }

    return napiCreateInt64(env, handle);
}

/**
 * @brief NAPI: 执行异步一元 RPC 调用
 *
 * JS 签名: clientUnaryCall(clientHandle: number, method: string, requestBytes: Uint8Array, options?: object): Promise<Uint8Array>
 *
 * 在 libuv 线程池中执行实际的 gRPC 调用，完成后通过 Promise 返回结果。
 *
 * @param args[0] 客户端句柄
 * @param args[1] 方法路径
 * @param args[2] 请求数据（Uint8Array）
 * @param args[3] 可选调用选项（timeoutMs、metadata）
 * @return Promise<Uint8Array>
 */
napi_value Napi_ClientUnaryCall(napi_env env, napi_callback_info info) {
    // Args: clientHandle, method, requestBytes, options?
    size_t argc = 4;
    napi_value args[4] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    auto *ctx = new AsyncUnaryCtx();
    ctx->clientHandle = napiGetInt64(env, args[0]);
    ctx->method = napiGetString(env, args[1]);
    ctx->requestBytes = napiGetBytes(env, args[2]);

    if (argc > 3 && args[3]) {
        napi_value timeoutVal;
        napi_get_named_property(env, args[3], "timeoutMs", &timeoutVal);
        if (timeoutVal) ctx->opts.timeoutMs = napiGetInt32(env, timeoutVal, -1);

        napi_value mdVal;
        napi_get_named_property(env, args[3], "metadata", &mdVal);
        if (mdVal) ctx->opts.initialMetadata = parseMetadataFromJs(env, mdVal);
    }

    napi_value promise;
    napi_create_promise(env, &ctx->deferred, &promise);

    napi_value workName;
    napi_create_string_utf8(env, "GrpcClientUnaryCall", NAPI_AUTO_LENGTH, &workName);
    napi_create_async_work(env, nullptr, workName,
                           ExecuteAsyncUnary, CompleteAsyncUnary,
                           ctx, &ctx->work);
    napi_queue_async_work(env, ctx->work);

    return promise;
}

/**
 * @brief NAPI: 创建流式调用
 *
 * JS 签名: clientCreateStream(clientHandle: number, method: string, options?: object): number
 *
 * @param args[0] 客户端句柄
 * @param args[1] 方法路径
 * @param args[2] 可选调用选项
 * @return 流句柄（int64）
 */
napi_value Napi_ClientCreateStream(napi_env env, napi_callback_info info) {
    // Args: clientHandle, method, options?
    size_t argc = 3;
    napi_value args[3] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t clientHandle = napiGetInt64(env, args[0]);
    std::string method = napiGetString(env, args[1]);

    grpc_harmony::CallOptions opts;
    if (argc > 2 && args[2]) {
        napi_value timeoutVal;
        napi_get_named_property(env, args[2], "timeoutMs", &timeoutVal);
        if (timeoutVal) opts.timeoutMs = napiGetInt32(env, timeoutVal, -1);
    }

    int64_t streamHandle = 0;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_clients.find(clientHandle);
        if (it != g_clients.end()) {
            auto stream = it->second->createStream(method, opts);
            streamHandle = nextHandle();
            g_streams[streamHandle] = std::move(stream);
        }
    }

    return napiCreateInt64(env, streamHandle);
}

/**
 * @brief NAPI: 关闭客户端并释放资源
 *
 * JS 签名: clientShutdown(clientHandle: number): void
 */
napi_value Napi_ClientShutdown(napi_env env, napi_callback_info info) {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    std::lock_guard<std::mutex> lock(g_handleMu);
    auto it = g_clients.find(handle);
    if (it != g_clients.end()) {
        it->second->shutdown();
        g_clients.erase(it);
    }

    napi_value undefined;
    napi_get_undefined(env, &undefined);
    return undefined;
}

// ===========================================================================
// Call / Stream operations — 流式调用操作 NAPI 函数
// ===========================================================================

/**
 * @brief NAPI: 向流发送消息
 *
 * JS 签名: callSendMessage(streamHandle: number, data: Uint8Array): boolean
 *
 * @param args[0] 流句柄
 * @param args[1] 消息数据（Uint8Array）
 * @return true 发送成功，false 失败
 */
napi_value Napi_CallSendMessage(napi_env env, napi_callback_info info) {
    // Args: streamHandle, data: Uint8Array
    size_t argc = 2;
    napi_value args[2] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    auto data = napiGetBytes(env, args[1]);

    grpc_harmony::Status status;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_streams.find(handle);
        if (it != g_streams.end()) {
            status = it->second->sendMessage(data);
        } else {
            status = grpc_harmony::Status(grpc_harmony::StatusCode::INTERNAL, "Invalid stream handle");
        }
    }

    napi_value result;
    napi_get_boolean(env, status.ok(), &result);
    return result;
}

/**
 * @brief NAPI: 从流异步接收消息
 *
 * JS 签名: callRecvMessage(streamHandle: number): Promise<Uint8Array | null>
 *
 * 在 libuv 线程池中执行接收操作，EOF 时 resolve(null)。
 *
 * @param args[0] 流句柄
 * @return Promise<Uint8Array | null>
 */
napi_value Napi_CallRecvMessage(napi_env env, napi_callback_info info) {
    // Args: streamHandle → returns Promise<Uint8Array | null>
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    auto *ctx = new AsyncStreamRecvCtx();
    ctx->streamHandle = napiGetInt64(env, args[0]);

    napi_value promise;
    napi_create_promise(env, &ctx->deferred, &promise);

    napi_value workName;
    napi_create_string_utf8(env, "GrpcStreamRecv", NAPI_AUTO_LENGTH, &workName);
    napi_create_async_work(env, nullptr, workName,
                           ExecuteAsyncStreamRecv, CompleteAsyncStreamRecv,
                           ctx, &ctx->work);
    napi_queue_async_work(env, ctx->work);

    return promise;
}

/**
 * @brief NAPI: 发送半关闭信号（通知服务端客户端不再发送）
 *
 * JS 签名: callSendClose(streamHandle: number): boolean
 */
napi_value Napi_CallSendClose(napi_env env, napi_callback_info info) {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);

    grpc_harmony::Status status;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_streams.find(handle);
        if (it != g_streams.end()) {
            status = it->second->writesDone();
        } else {
            status = grpc_harmony::Status(grpc_harmony::StatusCode::INTERNAL, "Invalid stream handle");
        }
    }

    napi_value result;
    napi_get_boolean(env, status.ok(), &result);
    return result;
}

/**
 * @brief NAPI: 结束流式调用，返回尾部元数据和状态码
 *
 * JS 签名: callFinish(streamHandle: number): { code: number, details: string, trailingMetadata: object }
 *
 * 完成后自动从句柄注册表中移除流实例。
 */
napi_value Napi_CallFinish(napi_env env, napi_callback_info info) {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);

    grpc_harmony::Metadata trailingMd;
    grpc_harmony::StatusCode code;
    std::string details;

    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_streams.find(handle);
        if (it != g_streams.end()) {
            it->second->finish(&trailingMd, &code, &details);
            g_streams.erase(it);
        }
    }

    // Return { code, details, trailingMetadata }
    napi_value result;
    napi_create_object(env, &result);

    napi_value codeVal, detailsVal, mdVal;
    napi_create_int32(env, static_cast<int32_t>(code), &codeVal);
    napi_create_string_utf8(env, details.c_str(), details.size(), &detailsVal);
    mdVal = metadataToJsObject(env, trailingMd);

    napi_set_named_property(env, result, "code", codeVal);
    napi_set_named_property(env, result, "details", detailsVal);
    napi_set_named_property(env, result, "trailingMetadata", mdVal);

    return result;
}

// ===========================================================================
// Metadata — 元数据管理 NAPI 函数
// ===========================================================================

/**
 * @brief NAPI: 创建空的元数据实例
 *
 * JS 签名: metadataCreate(): number
 * @return 元数据句柄（int64）
 */
napi_value Napi_MetadataCreate(napi_env env, napi_callback_info info) {
    int64_t handle;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        handle = nextHandle();
        g_metadata[handle] = grpc_harmony::Metadata();
    }
    return napiCreateInt64(env, handle);
}

/**
 * @brief NAPI: 向元数据添加键值对
 *
 * JS 签名: metadataAdd(handle: number, key: string, value: string): void
 */
napi_value Napi_MetadataAdd(napi_env env, napi_callback_info info) {
    size_t argc = 3;
    napi_value args[3] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    std::string key = napiGetString(env, args[1]);
    std::string value = napiGetString(env, args[2]);

    std::lock_guard<std::mutex> lock(g_handleMu);
    auto it = g_metadata.find(handle);
    if (it != g_metadata.end()) {
        it->second.add(key, value);
    }

    napi_value undefined;
    napi_get_undefined(env, &undefined);
    return undefined;
}

/**
 * @brief NAPI: 获取元数据中指定键的第一个值
 *
 * JS 签名: metadataGet(handle: number, key: string): string
 */
napi_value Napi_MetadataGet(napi_env env, napi_callback_info info) {
    size_t argc = 2;
    napi_value args[2] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    std::string key = napiGetString(env, args[1]);

    std::string value;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_metadata.find(handle);
        if (it != g_metadata.end()) {
            value = it->second.get(key);
        }
    }

    napi_value result;
    napi_create_string_utf8(env, value.c_str(), value.size(), &result);
    return result;
}

/**
 * @brief NAPI: 获取元数据中指定键的所有值
 *
 * JS 签名: metadataGetAll(handle: number, key: string): string[]
 */
napi_value Napi_MetadataGetAll(napi_env env, napi_callback_info info) {
    size_t argc = 2;
    napi_value args[2] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    std::string key = napiGetString(env, args[1]);

    std::vector<std::string> values;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_metadata.find(handle);
        if (it != g_metadata.end()) {
            values = it->second.getAll(key);
        }
    }

    napi_value array;
    napi_create_array_with_length(env, values.size(), &array);
    for (size_t i = 0; i < values.size(); ++i) {
        napi_value val;
        napi_create_string_utf8(env, values[i].c_str(), values[i].size(), &val);
        napi_set_element(env, array, i, val);
    }
    return array;
}

/**
 * @brief NAPI: 移除元数据中指定键的所有条目
 *
 * JS 签名: metadataRemove(handle: number, key: string): void
 */
napi_value Napi_MetadataRemove(napi_env env, napi_callback_info info) {
    size_t argc = 2;
    napi_value args[2] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);
    std::string key = napiGetString(env, args[1]);

    std::lock_guard<std::mutex> lock(g_handleMu);
    auto it = g_metadata.find(handle);
    if (it != g_metadata.end()) {
        it->second.remove(key);
    }

    napi_value undefined;
    napi_get_undefined(env, &undefined);
    return undefined;
}

/**
 * @brief NAPI: 将元数据转换为 JS 对象
 *
 * JS 签名: metadataToMap(handle: number): object
 *
 * @return { key: value, ... } 格式的 JS 对象
 */
napi_value Napi_MetadataToMap(napi_env env, napi_callback_info info) {
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    int64_t handle = napiGetInt64(env, args[0]);

    grpc_harmony::Metadata md;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        auto it = g_metadata.find(handle);
        if (it != g_metadata.end()) {
            md = it->second;
        }
    }

    return metadataToJsObject(env, md);
}

// ===========================================================================
// Credentials — 凭证管理 NAPI 函数
// ===========================================================================

/**
 * @brief NAPI: 创建不安全（明文）凭证
 *
 * JS 签名: credsInsecure(): number
 * @return 哨兵句柄 0，表示不安全凭证
 */
napi_value Napi_CredsInsecure(napi_env env, napi_callback_info info) {
    // Returns a sentinel handle (0 = insecure)
    return napiCreateInt64(env, 0);
}

/**
 * @brief NAPI: 创建 SSL/TLS 凭证
 *
 * JS 签名: credsSsl(options?: { pemRootCerts?, pemPrivateKey?, pemCertChain? }): number
 *
 * @return 哨兵句柄 1，表示 SSL 凭证。实际 SSL 选项在 ClientCreate 时解析。
 */
napi_value Napi_CredsSsl(napi_env env, napi_callback_info info) {
    // Args: { pemRootCerts?, pemPrivateKey?, pemCertChain? }
    // Returns a sentinel handle (1 = ssl)
    // Actual SSL options are parsed in ClientCreate
    return napiCreateInt64(env, 1);
}

// ===========================================================================
// Interceptor — 拦截器管理 NAPI 函数
// ===========================================================================

/**
 * @brief NAPI: 创建拦截器
 *
 * JS 签名: interceptorCreate(options: { beforeSend?: function, afterReceive?: function }): number
 *
 * 当前为简化实现，创建空的 FunctionalInterceptor。
 * 完整实现需要使用 napi_threadsafe_function 实现跨线程 JS 回调。
 *
 * @param args[0] 配置对象（包含 beforeSend/afterReceive 回调）
 * @return 拦截器句柄（int64）
 */
napi_value Napi_InterceptorCreate(napi_env env, napi_callback_info info) {
    // Args: { beforeSend?: function, afterReceive?: function }
    // For now, create a placeholder interceptor handle
    size_t argc = 1;
    napi_value args[1] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    // Store JS callbacks for later use (simplified – real impl would use thread-safe function)
    auto interceptor = std::make_shared<grpc_harmony::FunctionalInterceptor>(
        nullptr, nullptr);

    int64_t handle;
    {
        std::lock_guard<std::mutex> lock(g_handleMu);
        handle = nextHandle();
        g_interceptors[handle] = interceptor;
    }

    return napiCreateInt64(env, handle);
}

// ===========================================================================
// Legacy unary call — 旧版一元调用接口（向后兼容）
//
// 保留此接口以兼容早期版本的 ArkTS 调用方式。
// 新代码应使用 clientCreate + clientUnaryCall 替代。
// ===========================================================================

/**
 * @brief 旧版异步一元调用的工作上下文
 */
struct LegacyCallData {
    std::string address;
    std::string method;
    std::vector<uint8_t> requestBytes;
    int32_t timeoutMs;

    std::vector<uint8_t> responseBytes;
    std::string errorMessage;
    bool success{false};

    napi_async_work work{nullptr};
    napi_deferred deferred{nullptr};
};

static void ExecuteLegacyCall(napi_env /*env*/, void *data) {
    auto *ctx = static_cast<LegacyCallData *>(data);

    grpc_init();

    grpc_channel_credentials *creds = grpc_insecure_credentials_create();
    grpc_channel *channel = grpc_channel_create(ctx->address.c_str(), creds, nullptr);
    grpc_channel_credentials_release(creds);

    grpc_completion_queue *cq = grpc_completion_queue_create_for_next(nullptr);

    gpr_timespec deadline = gpr_time_add(
        gpr_now(GPR_CLOCK_REALTIME),
        gpr_time_from_millis(ctx->timeoutMs, GPR_TIMESPAN));

    grpc_slice method_slice = grpc_slice_from_copied_string(ctx->method.c_str());
    grpc_call *call = grpc_channel_create_call(
        channel, nullptr, GRPC_PROPAGATE_DEFAULTS,
        cq, method_slice, nullptr, deadline, nullptr);
    grpc_slice_unref(method_slice);

    grpc_slice req_slice = grpc_slice_from_copied_buffer(
        reinterpret_cast<const char *>(ctx->requestBytes.data()),
        ctx->requestBytes.size());
    grpc_byte_buffer *request_buf = grpc_raw_byte_buffer_create(&req_slice, 1);
    grpc_slice_unref(req_slice);

    grpc_metadata_array send_initial_metadata, recv_initial_metadata, recv_trailing_metadata;
    grpc_metadata_array_init(&send_initial_metadata);
    grpc_metadata_array_init(&recv_initial_metadata);
    grpc_metadata_array_init(&recv_trailing_metadata);

    grpc_byte_buffer *response_buf = nullptr;
    grpc_status_code status_code = GRPC_STATUS_UNKNOWN;
    grpc_slice status_details = grpc_empty_slice();

    grpc_op ops[6];
    memset(ops, 0, sizeof(ops));
    ops[0].op = GRPC_OP_SEND_INITIAL_METADATA;
    ops[1].op = GRPC_OP_SEND_MESSAGE;
    ops[1].data.send_message.send_message = request_buf;
    ops[2].op = GRPC_OP_SEND_CLOSE_FROM_CLIENT;
    ops[3].op = GRPC_OP_RECV_INITIAL_METADATA;
    ops[3].data.recv_initial_metadata.recv_initial_metadata = &recv_initial_metadata;
    ops[4].op = GRPC_OP_RECV_MESSAGE;
    ops[4].data.recv_message.recv_message = &response_buf;
    ops[5].op = GRPC_OP_RECV_STATUS_ON_CLIENT;
    ops[5].data.recv_status_on_client.trailing_metadata = &recv_trailing_metadata;
    ops[5].data.recv_status_on_client.status = &status_code;
    ops[5].data.recv_status_on_client.status_details = &status_details;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error call_err = grpc_call_start_batch(call, ops, 6, tag, nullptr);

    if (call_err == GRPC_CALL_OK) {
        grpc_event ev = grpc_completion_queue_next(cq, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
        if (ev.type == GRPC_OP_COMPLETE && ev.success && status_code == GRPC_STATUS_OK) {
            if (response_buf) {
                grpc_byte_buffer_reader reader;
                if (grpc_byte_buffer_reader_init(&reader, response_buf)) {
                    grpc_slice chunk;
                    while (grpc_byte_buffer_reader_next(&reader, &chunk)) {
                        const uint8_t *begin = GRPC_SLICE_START_PTR(chunk);
                        size_t len = GRPC_SLICE_LENGTH(chunk);
                        ctx->responseBytes.insert(ctx->responseBytes.end(), begin, begin + len);
                        grpc_slice_unref(chunk);
                    }
                    grpc_byte_buffer_reader_destroy(&reader);
                }
            }
            ctx->success = true;
        } else {
            ctx->errorMessage = "gRPC failed, status=" + std::to_string(static_cast<int>(status_code));
            if (GRPC_SLICE_LENGTH(status_details) > 0) {
                ctx->errorMessage += ": ";
                ctx->errorMessage += std::string(
                    reinterpret_cast<const char *>(GRPC_SLICE_START_PTR(status_details)),
                    GRPC_SLICE_LENGTH(status_details));
            }
        }
    } else {
        ctx->errorMessage = "grpc_call_start_batch error=" + std::to_string(call_err);
    }

    grpc_byte_buffer_destroy(request_buf);
    if (response_buf) grpc_byte_buffer_destroy(response_buf);
    grpc_metadata_array_destroy(&send_initial_metadata);
    grpc_metadata_array_destroy(&recv_initial_metadata);
    grpc_metadata_array_destroy(&recv_trailing_metadata);
    grpc_slice_unref(status_details);
    grpc_call_unref(call);
    grpc_completion_queue_shutdown(cq);
    grpc_event ev;
    do {
        ev = grpc_completion_queue_next(cq, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
    } while (ev.type != GRPC_QUEUE_SHUTDOWN);
    grpc_completion_queue_destroy(cq);
    grpc_channel_destroy(channel);
    grpc_shutdown();
}

static void CompleteLegacyCall(napi_env env, napi_status /*status*/, void *data) {
    auto *ctx = static_cast<LegacyCallData *>(data);

    if (ctx->success) {
        napi_resolve_deferred(env, ctx->deferred, napiCreateBytes(env, ctx->responseBytes));
    } else {
        napi_value errMsg;
        napi_create_string_utf8(env, ctx->errorMessage.c_str(), ctx->errorMessage.size(), &errMsg);
        napi_value error;
        napi_create_error(env, nullptr, errMsg, &error);
        napi_reject_deferred(env, ctx->deferred, error);
    }

    napi_delete_async_work(env, ctx->work);
    delete ctx;
}

napi_value Napi_GrpcUnaryCall(napi_env env, napi_callback_info info) {
    size_t argc = 4;
    napi_value args[4] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    auto *ctx = new LegacyCallData();
    ctx->address = napiGetString(env, args[0]);
    ctx->method = napiGetString(env, args[1]);
    ctx->requestBytes = napiGetBytes(env, args[2]);
    ctx->timeoutMs = napiGetInt32(env, args[3], 10000);

    napi_value promise;
    napi_create_promise(env, &ctx->deferred, &promise);

    napi_value workName;
    napi_create_string_utf8(env, "GrpcUnaryCall", NAPI_AUTO_LENGTH, &workName);
    napi_create_async_work(env, nullptr, workName,
                           ExecuteLegacyCall, CompleteLegacyCall,
                           ctx, &ctx->work);
    napi_queue_async_work(env, ctx->work);

    return promise;
}
