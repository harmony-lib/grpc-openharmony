/**
 * @file grpc_client.cpp
 * @brief gRPC 客户端高层封装，提供 Builder 模式构建和一元/流式调用接口
 *
 * 通过 Builder 模式简化客户端配置，内部管理通道、拦截器链的生命周期，
 * 并在调用时自动执行拦截器的 beforeSend/afterReceive 钩子。
 */

#include "grpc_client.h"

#include <grpc/grpc.h>

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// Builder — 客户端构建器，支持链式配置
// ---------------------------------------------------------------------------

/**
 * @brief 构造 Builder，初始化目标地址和空拦截器链
 *
 * @param target 服务端地址，格式为 "host:port"
 */
GrpcClient::Builder::Builder(const std::string &target)
    : target_(target),
      interceptors_(std::make_shared<InterceptorChain>()) {}

/**
 * @brief 设置通道凭证（安全/不安全）
 *
 * @param creds 通道凭证对象，将被移动到内部存储
 * @return Builder 引用，支持链式调用
 */
GrpcClient::Builder &GrpcClient::Builder::withCredentials(ChannelCredentials creds) {
    creds_ = new ChannelCredentials(std::move(creds));
    return *this;
}

/**
 * @brief 设置默认调用超时时间
 *
 * @param ms 超时时间（毫秒）
 * @return Builder 引用
 */
GrpcClient::Builder &GrpcClient::Builder::withDefaultTimeout(int32_t ms) {
    options_.defaultTimeoutMs = ms;
    return *this;
}

/**
 * @brief 设置通道选项
 *
 * @param opts 通道配置选项
 * @return Builder 引用
 */
GrpcClient::Builder &GrpcClient::Builder::withChannelOptions(const ChannelOptions &opts) {
    options_ = opts;
    return *this;
}

/**
 * @brief 添加拦截器到拦截器链
 *
 * 拦截器按添加顺序执行 beforeSend，按逆序执行 afterReceive。
 *
 * @param interceptor 拦截器共享指针
 * @return Builder 引用
 */
GrpcClient::Builder &GrpcClient::Builder::addInterceptor(
    std::shared_ptr<Interceptor> interceptor) {
    interceptors_->add(std::move(interceptor));
    return *this;
}

/**
 * @brief 设置最大接收消息大小
 *
 * @param bytes 最大字节数
 * @return Builder 引用
 */
GrpcClient::Builder &GrpcClient::Builder::withMaxReceiveMessageSize(int32_t bytes) {
    options_.maxReceiveMessageSize = bytes;
    return *this;
}

/**
 * @brief 设置最大发送消息大小
 *
 * @param bytes 最大字节数
 * @return Builder 引用
 */
GrpcClient::Builder &GrpcClient::Builder::withMaxSendMessageSize(int32_t bytes) {
    options_.maxSendMessageSize = bytes;
    return *this;
}

/**
 * @brief 设置用户代理前缀
 *
 * @param ua 用户代理字符串
 * @return Builder 引用
 */
GrpcClient::Builder &GrpcClient::Builder::withUserAgent(const std::string &ua) {
    options_.userAgentPrefix = ua;
    return *this;
}

/**
 * @brief 构建 GrpcClient 实例
 *
 * 若未显式设置凭证，默认使用不安全（明文）连接。
 * 构建完成后释放内部临时凭证存储。
 *
 * @return GrpcClient 的共享指针
 */
std::shared_ptr<GrpcClient> GrpcClient::Builder::build() {
    ChannelCredentials defaultCreds = ChannelCredentials::Insecure();
    ChannelCredentials &effectiveCreds = creds_ ? *creds_ : defaultCreds;

    auto channel = GrpcChannel::Create(target_, effectiveCreds, options_, interceptors_);

    // 释放临时凭证存储
    if (creds_) {
        delete creds_;
        creds_ = nullptr;
    }

    return std::shared_ptr<GrpcClient>(new GrpcClient(channel));
}

// ---------------------------------------------------------------------------
// Constructor — 构造函数
// ---------------------------------------------------------------------------

/**
 * @brief 构造 GrpcClient，绑定到已创建的通道
 *
 * @param channel gRPC 通道共享指针
 */
GrpcClient::GrpcClient(std::shared_ptr<GrpcChannel> channel)
    : channel_(std::move(channel)) {}

// ---------------------------------------------------------------------------
// 一元调用
// ---------------------------------------------------------------------------

/**
 * @brief 执行一元 RPC 调用
 *
 * 完整流程：创建调用 → 执行拦截器 beforeSend → 发送请求 → 接收响应
 * → 执行拦截器 afterReceive → 返回结果。
 *
 * @param method       方法路径，格式为 "/package.Service/MethodName"
 * @param request      请求数据（序列化后的 protobuf 二进制）
 * @param outStatus    输出参数，接收调用状态（可为 nullptr）
 * @param opts         调用选项（超时、元数据等）
 * @param outTrailingMd 输出参数，接收尾部元数据（可为 nullptr）
 * @return 响应数据，调用失败时返回空向量
 */
std::vector<uint8_t> GrpcClient::unaryCall(
    const std::string &method,
    const std::vector<uint8_t> &request,
    Status *outStatus,
    const CallOptions &opts,
    Metadata *outTrailingMd) {

    int32_t timeoutMs = opts.timeoutMs > 0 ? opts.timeoutMs : -1;
    auto call = channel_->CreateCall(method, timeoutMs);

    // 构建拦截器上下文
    InterceptorContext ctx;
    ctx.method = method;
    ctx.requestMetadata = opts.initialMetadata;
    ctx.requestBytes = request;

    // 执行 beforeSend 拦截器链，若任一拦截器返回 false 则中止调用
    if (channel_->interceptors() && !channel_->interceptors()->executeBeforeSend(ctx)) {
        if (outStatus) *outStatus = ctx.status;
        return {};
    }

    std::vector<uint8_t> response;
    Metadata recvInitialMd;
    Metadata recvTrailingMd;

    // 执行实际的 RPC 调用
    Status status = call->unaryCall(ctx.requestBytes, response,
                                    &recvInitialMd, &recvTrailingMd);

    // 更新拦截器上下文
    ctx.responseBytes = response;
    ctx.responseMetadata = recvInitialMd;
    ctx.trailingMetadata = recvTrailingMd;
    ctx.status = status;

    // 执行 afterReceive 拦截器链（逆序）
    if (channel_->interceptors()) {
        channel_->interceptors()->executeAfterReceive(ctx);
    }

    if (outStatus) *outStatus = ctx.status;
    if (outTrailingMd) *outTrailingMd = ctx.trailingMetadata;

    return ctx.responseBytes;
}

// ---------------------------------------------------------------------------
// 流式调用
// ---------------------------------------------------------------------------

/**
 * @brief 创建流式调用
 *
 * @param method 方法路径
 * @param opts   调用选项
 * @return GrpcStream 对象，用于后续的流式消息收发
 */
std::unique_ptr<GrpcStream> GrpcClient::createStream(
    const std::string &method,
    const CallOptions &opts) {

    int32_t timeoutMs = opts.timeoutMs > 0 ? opts.timeoutMs : -1;
    auto call = channel_->CreateCall(method, timeoutMs);

    return std::unique_ptr<GrpcStream>(
        new GrpcStream(channel_, std::move(call)));
}

// ---------------------------------------------------------------------------
// 关闭
// ---------------------------------------------------------------------------

/**
 * @brief 关闭客户端，释放通道资源
 *
 * 通道的析构函数会处理完成队列的关闭和通道的销毁。
 */
void GrpcClient::shutdown() {
    channel_.reset();
}

} // namespace grpc_harmony
