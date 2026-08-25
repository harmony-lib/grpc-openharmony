/**
 * @file grpc_call.cpp
 * @brief gRPC 调用实现，封装一元调用和流式调用的底层操作
 *
 * 基于 gRPC-Core 的 call API，提供一元 RPC、流式消息发送/接收、
 * 元数据处理以及调用状态管理等功能。
 */

#include "grpc_call.h"
#include "grpc_channel.h"

#include <grpc/grpc.h>
#include <grpc/slice.h>
#include <grpc/byte_buffer.h>
#include <grpc/byte_buffer_reader.h>
#include <grpc/support/time.h>

#include <cstring>

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// Constructor / Destructor — 构造与析构
// ---------------------------------------------------------------------------

/**
 * @brief 构造 GrpcCall，接管 grpc_call 指针的所有权
 *
 * @param channel 所属通道的共享指针，保持通道生命周期
 * @param call    gRPC 原生调用指针
 * @param cq      完成队列，用于异步事件通知
 */
GrpcCall::GrpcCall(std::shared_ptr<GrpcChannel> channel,
                   grpc_call *call,
                   grpc_completion_queue *cq)
    : channel_(std::move(channel)), call_(call), cq_(cq) {}

/**
 * @brief 析构函数，释放底层 gRPC 调用资源
 */
GrpcCall::~GrpcCall() {
    if (call_) {
        grpc_call_unref(call_);
        call_ = nullptr;
    }
}

// ---------------------------------------------------------------------------
// 辅助函数：从 grpc_byte_buffer 读取数据到 vector
// ---------------------------------------------------------------------------

/**
 * @brief 从 gRPC 字节缓冲区读取数据到输出向量
 *
 * 遍历缓冲区中的所有 slice 块，将数据拼接到 out 中。
 *
 * @param buf gRPC 字节缓冲区指针
 * @param out 输出数据向量
 * @return true 读取成功，false 缓冲区为空或初始化失败
 */
static bool readByteBuffer(grpc_byte_buffer *buf, std::vector<uint8_t> &out) {
    if (!buf) return false;
    grpc_byte_buffer_reader reader;
    if (!grpc_byte_buffer_reader_init(&reader, buf)) return false;
    grpc_slice chunk;
    while (grpc_byte_buffer_reader_next(&reader, &chunk)) {
        const uint8_t *data = GRPC_SLICE_START_PTR(chunk);
        size_t len = GRPC_SLICE_LENGTH(chunk);
        out.insert(out.end(), data, data + len);
        grpc_slice_unref(chunk);
    }
    grpc_byte_buffer_reader_destroy(&reader);
    return true;
}

// ---------------------------------------------------------------------------
// 辅助函数：从 vector 创建 grpc_byte_buffer
// ---------------------------------------------------------------------------

/**
 * @brief 从数据向量创建 gRPC 字节缓冲区
 *
 * @param data 要封装的二进制数据
 * @return 新创建的 gRPC 字节缓冲区，调用方负责销毁
 */
static grpc_byte_buffer *createByteBuffer(const std::vector<uint8_t> &data) {
    grpc_slice slice = grpc_slice_from_copied_buffer(
        reinterpret_cast<const char *>(data.data()), data.size());
    grpc_byte_buffer *buf = grpc_raw_byte_buffer_create(&slice, 1);
    grpc_slice_unref(slice);
    return buf;
}

// ---------------------------------------------------------------------------
// 辅助函数：等待完成队列事件
// ---------------------------------------------------------------------------

/**
 * @brief 等待完成队列中的一个事件
 *
 * @param cq        完成队列
 * @param timeoutMs 超时时间（毫秒）
 * @return 事件对象
 */
static grpc_event waitForEvent(grpc_completion_queue *cq, int32_t timeoutMs) {
    gpr_timespec deadline = gpr_time_add(
        gpr_now(GPR_CLOCK_REALTIME),
        gpr_time_from_millis(timeoutMs, GPR_TIMESPAN));
    return grpc_completion_queue_next(cq, deadline, nullptr);
}

// ---------------------------------------------------------------------------
// 一元调用
// ---------------------------------------------------------------------------

/**
 * @brief 执行一元 RPC 调用
 *
 * 在单次批量操作中完成：发送初始元数据、发送请求消息、关闭客户端发送、
 * 接收初始元数据、接收响应消息、接收尾部状态。
 *
 * @param request       请求数据（序列化后的 protobuf 二进制）
 * @param response      输出参数，接收响应数据
 * @param recvInitialMd 输出参数，接收服务端初始元数据（可为 nullptr）
 * @param recvTrailingMd 输出参数，接收服务端尾部元数据（可为 nullptr）
 * @return 调用状态，包含状态码和详细信息
 */
Status GrpcCall::unaryCall(const std::vector<uint8_t> &request,
                           std::vector<uint8_t> &response,
                           Metadata *recvInitialMd,
                           Metadata *recvTrailingMd) {
    // 初始化元数据数组
    grpc_metadata_array sendInitialMdArr;
    grpc_metadata_array_init(&sendInitialMdArr);
    grpc_metadata_array recvInitialMdArr;
    grpc_metadata_array_init(&recvInitialMdArr);
    grpc_metadata_array recvTrailingMdArr;
    grpc_metadata_array_init(&recvTrailingMdArr);

    grpc_byte_buffer *reqBuf = createByteBuffer(request);
    grpc_byte_buffer *respBuf = nullptr;
    grpc_status_code statusCode = GRPC_STATUS_OK;
    grpc_slice statusDetails = grpc_empty_slice();

    // 构建 6 个操作的批量请求：发送 3 个 + 接收 3 个
    grpc_op ops[6];
    memset(ops, 0, sizeof(ops));

    ops[0].op = GRPC_OP_SEND_INITIAL_METADATA;
    ops[0].data.send_initial_metadata.count = 0;
    ops[0].data.send_initial_metadata.metadata = nullptr;

    ops[1].op = GRPC_OP_SEND_MESSAGE;
    ops[1].data.send_message.send_message = reqBuf;

    ops[2].op = GRPC_OP_SEND_CLOSE_FROM_CLIENT;

    ops[3].op = GRPC_OP_RECV_INITIAL_METADATA;
    ops[3].data.recv_initial_metadata.recv_initial_metadata = &recvInitialMdArr;

    ops[4].op = GRPC_OP_RECV_MESSAGE;
    ops[4].data.recv_message.recv_message = &respBuf;

    ops[5].op = GRPC_OP_RECV_STATUS_ON_CLIENT;
    ops[5].data.recv_status_on_client.trailing_metadata = &recvTrailingMdArr;
    ops[5].data.recv_status_on_client.status = &statusCode;
    ops[5].data.recv_status_on_client.status_details = &statusDetails;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error err = grpc_call_start_batch(call_, ops, 6, tag, nullptr);

    Status result;
    if (err == GRPC_CALL_OK) {
        // 等待批量操作完成
        grpc_event ev = grpc_completion_queue_next(
            cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);

        if (ev.type == GRPC_OP_COMPLETE && ev.success &&
            statusCode == GRPC_STATUS_OK) {
            readByteBuffer(respBuf, response);
            result = Status::Ok();
        } else {
            // 调用失败，提取状态详情
            std::string details;
            if (GRPC_SLICE_LENGTH(statusDetails) > 0) {
                details = std::string(
                    reinterpret_cast<const char *>(GRPC_SLICE_START_PTR(statusDetails)),
                    GRPC_SLICE_LENGTH(statusDetails));
            }
            result = Status(static_cast<StatusCode>(statusCode), details);
        }
    } else {
        result = Status(StatusCode::INTERNAL,
                        "grpc_call_start_batch error=" + std::to_string(err));
    }

    // 按需拷贝元数据
    if (recvInitialMd) *recvInitialMd = Metadata::fromGrpcArray(recvInitialMdArr);
    if (recvTrailingMd) *recvTrailingMd = Metadata::fromGrpcArray(recvTrailingMdArr);

    // 释放所有临时资源
    grpc_byte_buffer_destroy(reqBuf);
    if (respBuf) grpc_byte_buffer_destroy(respBuf);
    grpc_metadata_array_destroy(&sendInitialMdArr);
    grpc_metadata_array_destroy(&recvInitialMdArr);
    grpc_metadata_array_destroy(&recvTrailingMdArr);
    grpc_slice_unref(statusDetails);

    return result;
}

// ---------------------------------------------------------------------------
// 流式操作：发送初始元数据
// ---------------------------------------------------------------------------

/**
 * @brief 发送流式调用的初始元数据
 *
 * @param md 要发送的元数据
 * @return 操作状态
 */
Status GrpcCall::sendInitialMetadata(const Metadata &md) {
    grpc_metadata_array mdArr = md.toGrpcArray();

    grpc_op op;
    memset(&op, 0, sizeof(op));
    op.op = GRPC_OP_SEND_INITIAL_METADATA;
    op.data.send_initial_metadata.count = mdArr.count;
    op.data.send_initial_metadata.metadata = mdArr.metadata;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);

    Status result;
    if (err == GRPC_CALL_OK) {
        grpc_event ev = grpc_completion_queue_next(
            cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
        if (ev.type == GRPC_OP_COMPLETE && ev.success) {
            result = Status::Ok();
        } else {
            result = Status(StatusCode::INTERNAL, "sendInitialMetadata failed");
        }
    } else {
        result = Status(StatusCode::INTERNAL,
                        "grpc_call_start_batch error=" + std::to_string(err));
    }

    grpc_metadata_array_destroy(&mdArr);
    return result;
}

// ---------------------------------------------------------------------------
// 流式操作：发送消息
// ---------------------------------------------------------------------------

/**
 * @brief 在流式调用中发送一条消息
 *
 * @param data         消息数据（序列化后的 protobuf 二进制）
 * @param writeOptions 写入选项（当前未使用，预留接口）
 * @return 操作状态
 */
Status GrpcCall::sendMessage(const std::vector<uint8_t> &data, bool /*writeOptions*/) {
    grpc_byte_buffer *buf = createByteBuffer(data);

    grpc_op op;
    memset(&op, 0, sizeof(op));
    op.op = GRPC_OP_SEND_MESSAGE;
    op.data.send_message.send_message = buf;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);

    Status result;
    if (err == GRPC_CALL_OK) {
        grpc_event ev = grpc_completion_queue_next(
            cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
        if (ev.type == GRPC_OP_COMPLETE && ev.success) {
            result = Status::Ok();
        } else {
            result = Status(StatusCode::INTERNAL, "sendMessage failed");
        }
    } else {
        result = Status(StatusCode::INTERNAL,
                        "grpc_call_start_batch error=" + std::to_string(err));
    }

    grpc_byte_buffer_destroy(buf);
    return result;
}

// ---------------------------------------------------------------------------
// 流式操作：半关闭（通知服务端客户端不再发送）
// ---------------------------------------------------------------------------

/**
 * @brief 发送半关闭信号，通知服务端客户端已完成发送
 *
 * @return 操作状态
 */
Status GrpcCall::sendClose() {
    grpc_op op;
    memset(&op, 0, sizeof(op));
    op.op = GRPC_OP_SEND_CLOSE_FROM_CLIENT;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);

    if (err == GRPC_CALL_OK) {
        grpc_event ev = grpc_completion_queue_next(
            cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
        if (ev.type == GRPC_OP_COMPLETE && ev.success) {
            return Status::Ok();
        }
        return Status(StatusCode::INTERNAL, "sendClose failed");
    }
    return Status(StatusCode::INTERNAL,
                  "grpc_call_start_batch error=" + std::to_string(err));
}

// ---------------------------------------------------------------------------
// 流式操作：接收初始元数据
// ---------------------------------------------------------------------------

/**
 * @brief 接收服务端返回的初始元数据
 *
 * @param md 输出参数，存储接收到的元数据
 * @return 操作状态
 */
Status GrpcCall::recvInitialMetadata(Metadata &md) {
    grpc_metadata_array mdArr;
    grpc_metadata_array_init(&mdArr);

    grpc_op op;
    memset(&op, 0, sizeof(op));
    op.op = GRPC_OP_RECV_INITIAL_METADATA;
    op.data.recv_initial_metadata.recv_initial_metadata = &mdArr;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);

    Status result;
    if (err == GRPC_CALL_OK) {
        grpc_event ev = grpc_completion_queue_next(
            cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
        if (ev.type == GRPC_OP_COMPLETE && ev.success) {
            md = Metadata::fromGrpcArray(mdArr);
            result = Status::Ok();
        } else {
            result = Status(StatusCode::INTERNAL, "recvInitialMetadata failed");
        }
    } else {
        result = Status(StatusCode::INTERNAL,
                        "grpc_call_start_batch error=" + std::to_string(err));
    }

    grpc_metadata_array_destroy(&mdArr);
    return result;
}

// ---------------------------------------------------------------------------
// 流式操作：接收消息
// ---------------------------------------------------------------------------

/**
 * @brief 从流式调用中接收一条消息
 *
 * @param data       输出参数，存储接收到的消息数据
 * @param gotMessage 输出参数，true 表示收到消息，false 表示 EOF
 * @return 操作状态
 */
Status GrpcCall::recvMessage(std::vector<uint8_t> &data, bool *gotMessage) {
    grpc_byte_buffer *respBuf = nullptr;

    grpc_op op;
    memset(&op, 0, sizeof(op));
    op.op = GRPC_OP_RECV_MESSAGE;
    op.data.recv_message.recv_message = &respBuf;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);

    Status result;
    if (err == GRPC_CALL_OK) {
        grpc_event ev = grpc_completion_queue_next(
            cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
        if (ev.type == GRPC_OP_COMPLETE && ev.success) {
            if (respBuf) {
                readByteBuffer(respBuf, data);
                *gotMessage = true;
            } else {
                *gotMessage = false;  // EOF — 服务端已关闭发送
            }
            result = Status::Ok();
        } else {
            *gotMessage = false;
            result = Status(StatusCode::INTERNAL, "recvMessage failed");
        }
    } else {
        *gotMessage = false;
        result = Status(StatusCode::INTERNAL,
                        "grpc_call_start_batch error=" + std::to_string(err));
    }

    if (respBuf) grpc_byte_buffer_destroy(respBuf);
    return result;
}

// ---------------------------------------------------------------------------
// 流式操作：接收尾部元数据和状态
// ---------------------------------------------------------------------------

/**
 * @brief 接收服务端返回的尾部元数据和调用状态
 *
 * 通常在流式调用的最后阶段调用，获取最终的调用结果。
 *
 * @param md      输出参数，存储尾部元数据
 * @param code    输出参数，存储状态码
 * @param details 输出参数，存储状态详情字符串
 * @return 调用的最终状态
 */
Status GrpcCall::recvTrailingMetadata(Metadata &md, StatusCode *code, std::string *details) {
    grpc_metadata_array trailingMdArr;
    grpc_metadata_array_init(&trailingMdArr);
    grpc_status_code statusCode = GRPC_STATUS_OK;
    grpc_slice statusDetails = grpc_empty_slice();

    grpc_op op;
    memset(&op, 0, sizeof(op));
    op.op = GRPC_OP_RECV_STATUS_ON_CLIENT;
    op.data.recv_status_on_client.trailing_metadata = &trailingMdArr;
    op.data.recv_status_on_client.status = &statusCode;
    op.data.recv_status_on_client.status_details = &statusDetails;

    void *tag = reinterpret_cast<void *>(1);
    grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);

    Status result;
    if (err == GRPC_CALL_OK) {
        grpc_event ev = grpc_completion_queue_next(
            cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
        if (ev.type == GRPC_OP_COMPLETE && ev.success) {
            md = Metadata::fromGrpcArray(trailingMdArr);
            if (code) *code = static_cast<StatusCode>(statusCode);
            if (details && GRPC_SLICE_LENGTH(statusDetails) > 0) {
                *details = std::string(
                    reinterpret_cast<const char *>(GRPC_SLICE_START_PTR(statusDetails)),
                    GRPC_SLICE_LENGTH(statusDetails));
            }
            result = Status(static_cast<StatusCode>(statusCode),
                            details ? *details : "");
        } else {
            result = Status(StatusCode::INTERNAL, "recvTrailingMetadata failed");
        }
    } else {
        result = Status(StatusCode::INTERNAL,
                        "grpc_call_start_batch error=" + std::to_string(err));
    }

    grpc_metadata_array_destroy(&trailingMdArr);
    grpc_slice_unref(statusDetails);
    return result;
}

} // namespace grpc_harmony
