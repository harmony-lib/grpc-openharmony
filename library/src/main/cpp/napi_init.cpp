/**
 * @file napi_init.cpp
 * @brief NAPI 模块初始化入口，注册所有导出的原生函数
 *
 * 本文件包含：
 * 1. 旧版一元调用的完整实现（GrpcCallData 结构体及 ExecuteGrpcCall/CompleteGrpcCall）
 * 2. 模块初始化函数 Init，注册所有 NAPI 导出函数
 * 3. 模块注册入口 RegisterLibraryModule
 *
 * 旧版接口通过 grpcUnaryCall 导出，直接在 libuv 线程中执行完整的 gRPC 调用流程。
 * 新版接口通过 napi_bridge.cpp 中的 clientCreate/clientUnaryCall 等函数提供更灵活的调用方式。
 */

#include "napi/native_api.h"
#include "napi/napi_bridge.h"

// 使用 gRPC C API — 不依赖 abseil (absl) 头文件
#include <grpc/grpc.h>
#include <grpc/credentials.h>
#include <grpc/byte_buffer.h>
#include <grpc/byte_buffer_reader.h>
#include <grpc/slice.h>
#include <grpc/status.h>
#include <grpc/support/time.h>

#include <string>
#include <vector>
#include <cstring>

// v2 gRPC C-core bridge (grpc_napi.cpp): registers grpcChannelCreate /
// grpcCallCreate / ... on this module's exports. Defined with C++ linkage.
void RegisterGrpcCoreNapi(napi_env env, napi_value exports);

// ---------------------------------------------------------------------------
// 旧版一元调用的异步工作上下文
// ---------------------------------------------------------------------------

/**
 * @brief 旧版一元 gRPC 调用的异步上下文
 *
 * 包含调用的输入参数和输出结果，以及 NAPI 异步工作句柄。
 * 在 libuv 线程池中执行实际的 gRPC 调用，完成后在 JS 主线程中 resolve/reject Promise。
 */
struct GrpcCallData {
    // 输入参数
    std::string address;                // 服务端地址
    std::string method;                 // 方法路径
    std::vector<uint8_t> requestBytes;  // 请求数据
    int32_t timeoutMs;                  // 超时时间（毫秒）

    // 输出结果
    std::vector<uint8_t> responseBytes; // 响应数据
    std::string errorMessage;           // 错误信息
    bool success{false};                // 是否成功

    // NAPI 句柄
    napi_async_work work{nullptr};
    napi_deferred deferred{nullptr};
};

// Runs on a libuv thread pool thread - may block
/**
 * @brief 旧版一元调用的执行回调（在 libuv 线程池中运行，可能阻塞）
 *
 * 完整的 gRPC 调用流程：初始化 → 创建通道 → 创建调用 → 构建请求 →
 * 批量操作（发送+接收） → 解析响应 → 清理资源。
 *
 * 注意：每次调用都会 grpc_init/grpc_shutdown，仅适用于低频场景。
 */
static void ExecuteGrpcCall(napi_env /*env*/, void *data) {
    auto *ctx = static_cast<GrpcCallData *>(data);

    grpc_init();

    // grpc_insecure_channel_create 在 gRPC 1.38+ 中已移除，
    // 改用 grpc_insecure_credentials_create() + grpc_channel_create() 替代。
    grpc_channel_credentials *creds = grpc_insecure_credentials_create();
    grpc_channel *channel =
        grpc_channel_create(ctx->address.c_str(), creds, nullptr);
    grpc_channel_credentials_release(creds);

    // 使用 create_for_next：与下方 grpc_completion_queue_next 保持一致。
    // 若混用 create_for_pluck 会导致 NULL vtable 解引用崩溃（SIGSEGV）。
    grpc_completion_queue *cq =
        grpc_completion_queue_create_for_next(nullptr);

    // Deadline — 计算调用截止时间
    gpr_timespec deadline = gpr_time_add(
        gpr_now(GPR_CLOCK_REALTIME),
        gpr_time_from_millis(ctx->timeoutMs, GPR_TIMESPAN));

    grpc_slice method_slice =
        grpc_slice_from_copied_string(ctx->method.c_str());

    grpc_call *call = grpc_channel_create_call(
        channel, nullptr, GRPC_PROPAGATE_DEFAULTS,
        cq, method_slice,
        /*host=*/nullptr, deadline, nullptr);

    grpc_slice_unref(method_slice);

    // Build request byte buffer — 构建请求字节缓冲区
    grpc_slice req_slice = grpc_slice_from_copied_buffer(
        reinterpret_cast<const char *>(ctx->requestBytes.data()),
        ctx->requestBytes.size());
    grpc_byte_buffer *request_buf =
        grpc_raw_byte_buffer_create(&req_slice, 1);
    grpc_slice_unref(req_slice);

    // Output handles — 初始化元数据数组和输出句柄
    grpc_metadata_array send_initial_metadata;
    grpc_metadata_array_init(&send_initial_metadata);
    grpc_metadata_array recv_initial_metadata;
    grpc_metadata_array_init(&recv_initial_metadata);
    grpc_metadata_array recv_trailing_metadata;
    grpc_metadata_array_init(&recv_trailing_metadata);
    grpc_byte_buffer *response_buf = nullptr;
    grpc_status_code status_code = GRPC_STATUS_UNKNOWN;
    grpc_slice status_details = grpc_empty_slice();

    // Six-op batch: send everything and receive everything in one shot
    // 构建 6 个操作的批量请求：一次完成发送和接收
    grpc_op ops[6];
    memset(ops, 0, sizeof(ops));

    ops[0].op = GRPC_OP_SEND_INITIAL_METADATA;
    ops[0].data.send_initial_metadata.count = 0;
    ops[0].data.send_initial_metadata.metadata = nullptr;
    ops[0].flags = 0;
    ops[0].reserved = nullptr;

    ops[1].op = GRPC_OP_SEND_MESSAGE;
    ops[1].data.send_message.send_message = request_buf;
    ops[1].flags = 0;
    ops[1].reserved = nullptr;

    ops[2].op = GRPC_OP_SEND_CLOSE_FROM_CLIENT;
    ops[2].flags = 0;
    ops[2].reserved = nullptr;

    ops[3].op = GRPC_OP_RECV_INITIAL_METADATA;
    ops[3].data.recv_initial_metadata.recv_initial_metadata =
        &recv_initial_metadata;
    ops[3].flags = 0;
    ops[3].reserved = nullptr;

    ops[4].op = GRPC_OP_RECV_MESSAGE;
    ops[4].data.recv_message.recv_message = &response_buf;
    ops[4].flags = 0;
    ops[4].reserved = nullptr;

    ops[5].op = GRPC_OP_RECV_STATUS_ON_CLIENT;
    ops[5].data.recv_status_on_client.trailing_metadata =
        &recv_trailing_metadata;
    ops[5].data.recv_status_on_client.status = &status_code;
    ops[5].data.recv_status_on_client.status_details = &status_details;
    ops[5].flags = 0;
    ops[5].reserved = nullptr;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error call_err =
        grpc_call_start_batch(call, ops, 6, tag, nullptr);

    if (call_err == GRPC_CALL_OK) {
        grpc_event ev = grpc_completion_queue_next(
            cq,
            gpr_inf_future(GPR_CLOCK_REALTIME),
            nullptr);

        if (ev.type == GRPC_OP_COMPLETE && ev.success &&
            status_code == GRPC_STATUS_OK) {
            if (response_buf) {
                grpc_byte_buffer_reader reader;
                if (grpc_byte_buffer_reader_init(&reader, response_buf)) {
                    grpc_slice chunk;
                    while (grpc_byte_buffer_reader_next(&reader, &chunk)) {
                        const uint8_t *begin =
                            GRPC_SLICE_START_PTR(chunk);
                        size_t len = GRPC_SLICE_LENGTH(chunk);
                        ctx->responseBytes.insert(
                            ctx->responseBytes.end(), begin, begin + len);
                        grpc_slice_unref(chunk);
                    }
                    grpc_byte_buffer_reader_destroy(&reader);
                }
            }
            ctx->success = true;
        } else {
            ctx->errorMessage =
                "gRPC failed, status=" +
                std::to_string(static_cast<int>(status_code));
            if (GRPC_SLICE_LENGTH(status_details) > 0) {
                ctx->errorMessage += ": ";
                ctx->errorMessage += std::string(
                    reinterpret_cast<const char *>(
                        GRPC_SLICE_START_PTR(status_details)),
                    GRPC_SLICE_LENGTH(status_details));
            }
            ctx->success = false;
        }
    } else {
        ctx->errorMessage =
            "grpc_call_start_batch error=" + std::to_string(call_err);
        ctx->success = false;
    }

    // Cleanup — 清理所有临时资源
    grpc_byte_buffer_destroy(request_buf);
    if (response_buf) {
        grpc_byte_buffer_destroy(response_buf);
    }
    grpc_metadata_array_destroy(&send_initial_metadata);
    grpc_metadata_array_destroy(&recv_initial_metadata);
    grpc_metadata_array_destroy(&recv_trailing_metadata);
    grpc_slice_unref(status_details);
    grpc_call_unref(call);
    grpc_completion_queue_shutdown(cq);
    // drain the CQ after shutdown
    grpc_event ev;
    do {
        ev = grpc_completion_queue_next(
            cq, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
    } while (ev.type != GRPC_QUEUE_SHUTDOWN);
    grpc_completion_queue_destroy(cq);
    grpc_channel_destroy(channel);
    grpc_shutdown();
}

// Runs back on the JS thread - resolve or reject the promise
/**
 * @brief 旧版一元调用的完成回调（在 JS 主线程中运行）
 *
 * 根据调用结果 resolve 或 reject Promise。
 * 成功时返回 Uint8Array，失败时返回 Error。
 */
static void CompleteGrpcCall(napi_env env, napi_status /*status*/, void *data) {
    auto *ctx = static_cast<GrpcCallData *>(data);

    if (ctx->success) {
        napi_value arrayBuffer;
        void *bufData = nullptr;
        napi_create_arraybuffer(env, ctx->responseBytes.size(), &bufData, &arrayBuffer);
        if (!ctx->responseBytes.empty()) {
            std::memcpy(bufData, ctx->responseBytes.data(), ctx->responseBytes.size());
        }
        napi_value uint8Array;
        napi_create_typedarray(env, napi_uint8_array, ctx->responseBytes.size(),
                               arrayBuffer, 0, &uint8Array);
        napi_resolve_deferred(env, ctx->deferred, uint8Array);
    } else {
        napi_value errMsg;
        napi_create_string_utf8(env, ctx->errorMessage.c_str(),
                                ctx->errorMessage.size(), &errMsg);
        napi_value error;
        napi_create_error(env, nullptr, errMsg, &error);
        napi_reject_deferred(env, ctx->deferred, error);
    }

    napi_delete_async_work(env, ctx->work);
    delete ctx;
}

// JS signature: grpcUnaryCall(address: string, method: string,
//                             requestBytes: Uint8Array, timeoutMs: number): Promise<Uint8Array>
/**
 * @brief NAPI: 旧版一元 gRPC 调用入口
 *
 * JS 签名: grpcUnaryCall(address: string, method: string, requestBytes: Uint8Array, timeoutMs: number): Promise<Uint8Array>
 *
 * 解析 JS 参数，创建异步上下文，将实际调用排队到 libuv 线程池。
 * 返回 Promise，在调用完成后 resolve 响应数据或 reject 错误。
 *
 * @param args[0] 服务端地址
 * @param args[1] 方法路径
 * @param args[2] 请求数据（Uint8Array）
 * @param args[3] 超时时间（毫秒）
 * @return Promise<Uint8Array>
 */
static napi_value GrpcUnaryCall(napi_env env, napi_callback_info info) {
    size_t argc = 4;
    napi_value args[4] = {nullptr};
    napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);

    // --- address ---
    // napi_get_value_string_utf8 requires a non-const char* buffer;
    // std::string::data() returns const char* in C++11, so use vector<char>.
    size_t addrLen = 0;
    napi_get_value_string_utf8(env, args[0], nullptr, 0, &addrLen);
    std::vector<char> addrBuf(addrLen + 1, '\0');
    napi_get_value_string_utf8(env, args[0], addrBuf.data(), addrLen + 1, &addrLen);
    std::string address(addrBuf.data(), addrLen);

    // --- method path ---
    size_t methodLen = 0;
    napi_get_value_string_utf8(env, args[1], nullptr, 0, &methodLen);
    std::vector<char> methodBuf(methodLen + 1, '\0');
    napi_get_value_string_utf8(env, args[1], methodBuf.data(), methodLen + 1, &methodLen);
    std::string method(methodBuf.data(), methodLen);

    // --- request bytes (Uint8Array) ---
    void *reqRawData = nullptr;
    size_t reqLen = 0;
    napi_typedarray_type arrType;
    napi_value backingBuffer;
    size_t byteOffset = 0;
    napi_get_typedarray_info(env, args[2], &arrType, &reqLen,
                             &reqRawData, &backingBuffer, &byteOffset);

    // --- timeout (ms) ---
    int32_t timeoutMs = 10000;
    napi_get_value_int32(env, args[3], &timeoutMs);

    // --- build async context ---
    auto *ctx = new GrpcCallData();
    ctx->address = address;
    ctx->method = method;
    ctx->requestBytes.assign(static_cast<uint8_t *>(reqRawData),
                             static_cast<uint8_t *>(reqRawData) + reqLen);
    ctx->timeoutMs = timeoutMs;

    // --- create promise ---
    napi_value promise;
    napi_create_promise(env, &ctx->deferred, &promise);

    // --- queue async work ---
    napi_value workName;
    napi_create_string_utf8(env, "GrpcUnaryCall", NAPI_AUTO_LENGTH, &workName);
    napi_create_async_work(env, nullptr, workName,
                           ExecuteGrpcCall, CompleteGrpcCall,
                           ctx, &ctx->work);
    napi_queue_async_work(env, ctx->work);

    return promise;
}

EXTERN_C_START
/**
 * @brief NAPI 模块初始化函数，注册所有导出的原生函数
 *
 * 将 C++ 实现的函数映射为 ArkTS 可调用的模块方法。
 * 导出函数分为以下几组：
 * - Legacy: 旧版一元调用（向后兼容）
 * - Channel: 通道管理（创建、状态查询、销毁）
 * - Client: 客户端管理（创建、一元调用、流式调用、关闭）
 * - Call/Stream: 流式操作（发送、接收、关闭、完成）
 * - Metadata: 元数据管理（创建、增删改查）
 * - Credentials: 凭证管理（不安全、SSL）
 * - Interceptor: 拦截器管理
 */
static napi_value Init(napi_env env, napi_value exports)
{
    napi_property_descriptor desc[] = {
        // ── Legacy unary (backward compat) ────────────────────────────────
        { "grpcUnaryCall", nullptr, GrpcUnaryCall, nullptr, nullptr, nullptr, napi_default, nullptr },

        // ── Channel ──────────────────────────────────────────────────────
        { "channelCreate",           nullptr, Napi_ChannelCreate,           nullptr, nullptr, nullptr, napi_default, nullptr },
        { "channelGetState",         nullptr, Napi_ChannelGetState,         nullptr, nullptr, nullptr, napi_default, nullptr },
        { "channelWaitForStateChange", nullptr, Napi_ChannelWaitForStateChange, nullptr, nullptr, nullptr, napi_default, nullptr },
        { "channelDestroy",          nullptr, Napi_ChannelDestroy,          nullptr, nullptr, nullptr, napi_default, nullptr },

        // ── Client ───────────────────────────────────────────────────────
        { "clientCreate",            nullptr, Napi_ClientCreate,            nullptr, nullptr, nullptr, napi_default, nullptr },
        { "clientUnaryCall",         nullptr, Napi_ClientUnaryCall,         nullptr, nullptr, nullptr, napi_default, nullptr },
        { "clientCreateStream",      nullptr, Napi_ClientCreateStream,      nullptr, nullptr, nullptr, napi_default, nullptr },
        { "clientShutdown",          nullptr, Napi_ClientShutdown,          nullptr, nullptr, nullptr, napi_default, nullptr },

        // ── Call / Stream ────────────────────────────────────────────────
        { "callSendMessage",         nullptr, Napi_CallSendMessage,         nullptr, nullptr, nullptr, napi_default, nullptr },
        { "callRecvMessage",         nullptr, Napi_CallRecvMessage,         nullptr, nullptr, nullptr, napi_default, nullptr },
        { "callSendClose",           nullptr, Napi_CallSendClose,           nullptr, nullptr, nullptr, napi_default, nullptr },
        { "callFinish",              nullptr, Napi_CallFinish,              nullptr, nullptr, nullptr, napi_default, nullptr },

        // ── Metadata ────────────────────────────────────────────────────
        { "metadataCreate",          nullptr, Napi_MetadataCreate,          nullptr, nullptr, nullptr, napi_default, nullptr },
        { "metadataAdd",             nullptr, Napi_MetadataAdd,             nullptr, nullptr, nullptr, napi_default, nullptr },
        { "metadataGet",             nullptr, Napi_MetadataGet,             nullptr, nullptr, nullptr, napi_default, nullptr },
        { "metadataGetAll",          nullptr, Napi_MetadataGetAll,          nullptr, nullptr, nullptr, napi_default, nullptr },
        { "metadataRemove",          nullptr, Napi_MetadataRemove,          nullptr, nullptr, nullptr, napi_default, nullptr },
        { "metadataToMap",           nullptr, Napi_MetadataToMap,           nullptr, nullptr, nullptr, napi_default, nullptr },

        // ── Credentials ─────────────────────────────────────────────────
        { "credsInsecure",           nullptr, Napi_CredsInsecure,           nullptr, nullptr, nullptr, napi_default, nullptr },
        { "credsSsl",                nullptr, Napi_CredsSsl,                nullptr, nullptr, nullptr, napi_default, nullptr },

        // ── Interceptor ─────────────────────────────────────────────────
        { "interceptorCreate",       nullptr, Napi_InterceptorCreate,       nullptr, nullptr, nullptr, napi_default, nullptr },
    };
    napi_define_properties(env, exports, sizeof(desc) / sizeof(desc[0]), desc);

    // ── v2 gRPC C-core bridge (@ohos/grpc-style facade) ──────────────────
    RegisterGrpcCoreNapi(env, exports);
    return exports;
}
EXTERN_C_END

static napi_module demoModule = {
    .nm_version = 1,
    .nm_flags = 0,
    .nm_filename = nullptr,
    .nm_register_func = Init,
    .nm_modname = "library",
    .nm_priv = ((void*)0),
    .reserved = { 0 },
};

extern "C" __attribute__((constructor)) void RegisterLibraryModule(void)
{
    napi_module_register(&demoModule);
}
