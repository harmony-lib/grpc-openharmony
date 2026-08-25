/**
 * @file grpc_stream.cpp
 * @brief gRPC 流式调用的高层封装，提供生命周期管理和事件回调机制
 *
 * 封装 GrpcCall 的流式操作，提供 start/sendMessage/writesDone/readMessage/finish
 * 等生命周期方法，并支持通过回调函数接收流事件通知。
 */

#include "grpc_stream.h"
#include "grpc_channel.h"

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// Constructor / Destructor — 构造与析构
// ---------------------------------------------------------------------------

/**
 * @brief 构造 GrpcStream，绑定通道和底层调用对象
 *
 * @param channel 所属通道的共享指针
 * @param call    底层 GrpcCall 对象（独占所有权）
 */
GrpcStream::GrpcStream(std::shared_ptr<GrpcChannel> channel,
                       std::unique_ptr<GrpcCall> call)
    : channel_(std::move(channel)), call_(std::move(call)) {}

/**
 * @brief 析构函数，确保流被正确关闭
 *
 * 若流尚未完成，尝试执行最佳清理：发送 writesDone 并调用 finish。
 */
GrpcStream::~GrpcStream() {
    if (!finished_.load()) {
        // 最佳努力清理，避免资源泄漏
        writesDone();
        finish();
    }
}

// ---------------------------------------------------------------------------
// 生命周期方法
// ---------------------------------------------------------------------------

/**
 * @brief 启动流式调用，发送初始元数据
 *
 * @param initialMd 初始元数据（可选）
 * @return 操作状态
 */
Status GrpcStream::start(const Metadata &initialMd) {
    Status s = call_->sendInitialMetadata(initialMd);
    if (!s.ok()) return s;

    // 触发 INITIAL_METADATA 事件回调
    if (callback_) {
        StreamEvent ev;
        ev.type = StreamEventType::INITIAL_METADATA;
        ev.metadata = initialMd;
        callback_(ev);
    }
    return Status::Ok();
}

/**
 * @brief 向服务端发送一条消息
 *
 * @param data 消息数据（序列化后的 protobuf 二进制）
 * @return 操作状态
 */
Status GrpcStream::sendMessage(const std::vector<uint8_t> &data) {
    return call_->sendMessage(data);
}

/**
 * @brief 发送半关闭信号，通知服务端客户端已完成发送
 *
 * @return 操作状态
 */
Status GrpcStream::writesDone() {
    return call_->sendClose();
}

/**
 * @brief 从服务端接收一条消息
 *
 * @param data       输出参数，存储接收到的消息数据
 * @param gotMessage 输出参数，true 表示收到消息，false 表示 EOF
 * @return 操作状态
 */
Status GrpcStream::readMessage(std::vector<uint8_t> &data, bool *gotMessage) {
    Status s = call_->recvMessage(data, gotMessage);
    if (s.ok() && *gotMessage && callback_) {
        // 触发 MESSAGE 事件回调
        StreamEvent ev;
        ev.type = StreamEventType::MESSAGE;
        ev.data = data;
        callback_(ev);
    }
    return s;
}

/**
 * @brief 结束流式调用，接收尾部元数据和最终状态
 *
 * @param trailingMd 输出参数，存储尾部元数据（可为 nullptr）
 * @param code       输出参数，存储状态码（可为 nullptr）
 * @param details    输出参数，存储状态详情（可为 nullptr）
 * @return 操作状态
 */
Status GrpcStream::finish(Metadata *trailingMd,
                          StatusCode *code,
                          std::string *details) {
    Metadata md;
    StatusCode sc = StatusCode::OK;
    std::string det;

    Status s = call_->recvTrailingMetadata(md, &sc, &det);

    if (trailingMd) *trailingMd = md;
    if (code) *code = sc;
    if (details) *details = det;

    finished_.store(true);

    // 触发 COMPLETE 事件回调
    if (callback_) {
        StreamEvent ev;
        ev.type = StreamEventType::COMPLETE;
        ev.metadata = md;
        ev.statusCode = sc;
        ev.statusDetail = det;
        callback_(ev);
    }

    return s;
}

// ---------------------------------------------------------------------------
// 异步事件驱动 API
// ---------------------------------------------------------------------------

/**
 * @brief 注册流事件回调函数
 *
 * 回调将在 INITIAL_METADATA、MESSAGE、HALF_CLOSE、COMPLETE 等事件时被调用。
 *
 * @param callback 事件回调函数
 */
void GrpcStream::onEvent(StreamCallback callback) {
    callback_ = std::move(callback);
}

} // namespace grpc_harmony
