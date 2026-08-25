/**
 * @file grpc_channel.cpp
 * @brief gRPC 通道实现，管理与服务端的连接生命周期
 *
 * 封装 gRPC-Core 的 channel API，提供通道创建、状态查询、
 * 状态变化等待以及 RPC 调用创建等功能。
 */

#include "grpc_channel.h"
#include "grpc_call.h"

#include <grpc/grpc.h>
#include <grpc/support/time.h>

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// Factory — 工厂方法，创建通道实例
// ---------------------------------------------------------------------------

/**
 * @brief 创建 gRPC 通道的工厂方法
 *
 * 根据目标地址、凭证、选项和拦截器链创建一个共享的 GrpcChannel 实例。
 * 内部会将 ChannelOptions 转换为 gRPC 原生的 channel_args 结构。
 *
 * @param target        服务端地址，格式为 "host:port"
 * @param creds         通道凭证（安全或不安全）
 * @param options       通道配置选项（超时、消息大小限制等）
 * @param interceptors  拦截器链，可为 nullptr
 * @return 通道的共享指针
 */
std::shared_ptr<GrpcChannel> GrpcChannel::Create(
    const std::string &target,
    const ChannelCredentials &creds,
    const ChannelOptions &options,
    std::shared_ptr<InterceptorChain> interceptors) {

    grpc_channel_credentials *rawCreds = creds.raw();

    // 将 ChannelOptions 转换为 gRPC 原生的 channel_args
    grpc_channel_args args;
    std::vector<grpc_arg> argList;
    std::vector<std::string> stringStorage; // 保持字符串生命周期，避免悬空指针

    // 配置最大接收消息长度
    if (options.maxReceiveMessageSize >= 0) {
        grpc_arg arg;
        arg.type = GRPC_ARG_INTEGER;
        arg.key = const_cast<char *>(GRPC_ARG_MAX_RECEIVE_MESSAGE_LENGTH);
        arg.value.integer = options.maxReceiveMessageSize;
        argList.push_back(arg);
    }
    // 配置最大发送消息长度
    if (options.maxSendMessageSize >= 0) {
        grpc_arg arg;
        arg.type = GRPC_ARG_INTEGER;
        arg.key = const_cast<char *>(GRPC_ARG_MAX_SEND_MESSAGE_LENGTH);
        arg.value.integer = options.maxSendMessageSize;
        argList.push_back(arg);
    }
    // 配置用户代理前缀
    if (!options.userAgentPrefix.empty()) {
        stringStorage.push_back(options.userAgentPrefix);
        grpc_arg arg;
        arg.type = GRPC_ARG_STRING;
        arg.key = const_cast<char *>(GRPC_ARG_PRIMARY_USER_AGENT_STRING);
        arg.value.string = const_cast<char *>(stringStorage.back().c_str());
        argList.push_back(arg);
    }

    args.num_args = argList.size();
    args.args = argList.empty() ? nullptr : argList.data();

    // 创建底层 gRPC 通道
    grpc_channel *channel = nullptr;
    if (creds.isInsecure()) {
        channel = grpc_channel_create(target.c_str(), rawCreds, &args);
    } else {
        channel = grpc_channel_create(target.c_str(), rawCreds, &args);
    }

    // 创建完成队列，用于异步事件通知
    grpc_completion_queue *cq = grpc_completion_queue_create_for_next(nullptr);

    // 若未提供拦截器链，创建空链
    if (!interceptors) {
        interceptors = std::make_shared<InterceptorChain>();
    }

    return std::shared_ptr<GrpcChannel>(
        new GrpcChannel(target, channel, cq, options, interceptors));
}

// ---------------------------------------------------------------------------
// Constructor / Destructor — 构造与析构
// ---------------------------------------------------------------------------

/**
 * @brief 私有构造函数，由工厂方法 Create 调用
 */
GrpcChannel::GrpcChannel(const std::string &target,
                         grpc_channel *channel,
                         grpc_completion_queue *cq,
                         const ChannelOptions &options,
                         std::shared_ptr<InterceptorChain> interceptors)
    : target_(target),
      channel_(channel),
      cq_(cq),
      options_(options),
      interceptors_(std::move(interceptors)) {}

/**
 * @brief 析构函数，安全关闭完成队列并销毁底层 gRPC 通道
 *
 * 先关闭完成队列并排空所有待处理事件，再销毁通道资源,
 * 避免资源泄漏和未定义行为。
 */
GrpcChannel::~GrpcChannel() {
    if (cq_) {
        // 关闭完成队列并排空所有事件，直到收到 SHUTDOWN 信号
        grpc_completion_queue_shutdown(cq_);
        grpc_event ev;
        do {
            ev = grpc_completion_queue_next(cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
        } while (ev.type != GRPC_QUEUE_SHUTDOWN);
        grpc_completion_queue_destroy(cq_);
        cq_ = nullptr;
    }
    if (channel_) {
        grpc_channel_destroy(channel_);
        channel_ = nullptr;
    }
}

// ---------------------------------------------------------------------------
// State — 通道连接状态管理
// ---------------------------------------------------------------------------

/**
 * @brief 获取通道当前的连接状态
 *
 * @param tryToConnect 若为 true，当通道处于 IDLE 状态时会尝试发起连接
 * @return 当前连接状态（IDLE/CONNECTING/READY/TRANSIENT_FAILURE/SHUTDOWN）
 */
grpc_connectivity_state GrpcChannel::getState(bool tryToConnect) {
    std::lock_guard<std::mutex> lock(mu_);
    return grpc_channel_check_connectivity_state(channel_, tryToConnect ? 1 : 0);
}

/**
 * @brief 等待通道连接状态发生变化
 *
 * 阻塞当前线程直到状态从 lastObserved 变化或超时。
 *
 * @param lastObserved 上次观察到的状态
 * @param timeoutMs    超时时间（毫秒）
 * @return 变化后的新状态，若超时则返回 lastObserved
 */
grpc_connectivity_state GrpcChannel::waitForStateChange(
    grpc_connectivity_state lastObserved,
    int32_t timeoutMs) {

    gpr_timespec deadline = gpr_time_add(
        gpr_now(GPR_CLOCK_REALTIME),
        gpr_time_from_millis(timeoutMs, GPR_TIMESPAN));

    // 注册状态变化监听，事件将投递到完成队列
    grpc_channel_watch_connectivity_state(
        channel_, lastObserved, deadline, cq_, nullptr);

    grpc_event ev = grpc_completion_queue_next(cq_, deadline, nullptr);
    if (ev.type == GRPC_OP_COMPLETE) {
        return grpc_channel_check_connectivity_state(channel_, 0);
    }
    return lastObserved;
}

// ---------------------------------------------------------------------------
// Call creation — 创建 RPC 调用
// ---------------------------------------------------------------------------

/**
 * @brief 创建一个新的 gRPC 调用
 *
 * 根据方法路径和超时时间创建底层 grpc_call 对象，并封装为 GrpcCall。
 * 若未指定超时，则使用通道的默认超时配置。
 *
 * @param method    方法路径，格式为 "/package.Service/MethodName"
 * @param timeoutMs 超时时间（毫秒），<=0 时使用默认值
 * @return 封装后的 GrpcCall 对象
 */
std::unique_ptr<GrpcCall> GrpcChannel::CreateCall(
    const std::string &method,
    int32_t timeoutMs) {

    // 使用指定超时或通道默认超时
    int32_t effectiveTimeout = (timeoutMs > 0) ? timeoutMs : options_.defaultTimeoutMs;

    gpr_timespec deadline = gpr_time_add(
        gpr_now(GPR_CLOCK_REALTIME),
        gpr_time_from_millis(effectiveTimeout, GPR_TIMESPAN));

    grpc_slice methodSlice = grpc_slice_from_copied_string(method.c_str());

    grpc_call *call = grpc_channel_create_call(
        channel_, nullptr, GRPC_PROPAGATE_DEFAULTS,
        cq_, methodSlice, nullptr, deadline, nullptr);

    grpc_slice_unref(methodSlice);

    return std::unique_ptr<GrpcCall>(new GrpcCall(shared_from_this(), call, cq_));
}

} // namespace grpc_harmony
