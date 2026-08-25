/**
 * @file grpc_interceptor.cpp
 * @brief gRPC 拦截器实现，提供拦截器链管理和函数式拦截器
 *
 * 拦截器链按添加顺序执行 beforeSend（发送前），按逆序执行 afterReceive（接收后），
 * 类似于洋葱模型。任一拦截器的 beforeSend 返回 false 可中止调用。
 */

#include "grpc_interceptor.h"

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// InterceptorChain — 拦截器链，管理多个拦截器的有序执行
// ---------------------------------------------------------------------------

/**
 * @brief 向拦截器链末尾添加一个拦截器
 *
 * @param interceptor 拦截器共享指针
 */
void InterceptorChain::add(std::shared_ptr<Interceptor> interceptor) {
    interceptors_.push_back(std::move(interceptor));
}

/**
 * @brief 按添加顺序依次执行所有拦截器的 beforeSend 钩子
 *
 * 若任一拦截器返回 false，后续拦截器不再执行，调用将被中止。
 *
 * @param ctx 拦截器上下文，包含请求元数据和数据
 * @return true 所有拦截器通过，false 有拦截器中止了调用
 */
bool InterceptorChain::executeBeforeSend(InterceptorContext &ctx) {
    for (auto &interceptor : interceptors_) {
        if (!interceptor->beforeSend(ctx)) {
            return false;
        }
    }
    return true;
}

/**
 * @brief 按逆序依次执行所有拦截器的 afterReceive 钩子
 *
 * 逆序执行确保与 beforeSend 形成对称的洋葱模型,
 * 最后添加的拦截器最先处理响应。
 *
 * @param ctx 拦截器上下文，包含响应元数据和数据
 */
void InterceptorChain::executeAfterReceive(InterceptorContext &ctx) {
    // 逆序执行（类似栈的后进先出）
    for (auto it = interceptors_.rbegin(); it != interceptors_.rend(); ++it) {
        (*it)->afterReceive(ctx);
    }
}

// ---------------------------------------------------------------------------
// FunctionalInterceptor — 函数式拦截器，通过回调函数实现拦截逻辑
// ---------------------------------------------------------------------------

/**
 * @brief 构造函数式拦截器
 *
 * @param beforeSend   发送前回调，返回 false 可中止调用（可为 nullptr）
 * @param afterReceive 接收后回调（可为 nullptr）
 */
FunctionalInterceptor::FunctionalInterceptor(BeforeSendFn beforeSend,
                                             AfterReceiveFn afterReceive)
    : beforeSend_(std::move(beforeSend)),
      afterReceive_(std::move(afterReceive)) {}

/**
 * @brief 执行发送前回调
 *
 * @param ctx 拦截器上下文
 * @return true 通过，false 中止调用
 */
bool FunctionalInterceptor::beforeSend(InterceptorContext &ctx) {
    if (beforeSend_) return beforeSend_(ctx);
    return true;
}

/**
 * @brief 执行接收后回调
 *
 * @param ctx 拦截器上下文
 */
void FunctionalInterceptor::afterReceive(InterceptorContext &ctx) {
    if (afterReceive_) afterReceive_(ctx);
}

} // namespace grpc_harmony
