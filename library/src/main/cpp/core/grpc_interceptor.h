#ifndef GRPC_HARMONY_INTERCEPTOR_H
#define GRPC_HARMONY_INTERCEPTOR_H

#include <string>
#include <vector>
#include <memory>
#include <functional>

#include "grpc_metadata.h"
#include "grpc_status.h"

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// InterceptorContext – data bag passed through the interceptor chain
// ---------------------------------------------------------------------------
struct InterceptorContext {
    std::string method;          // e.g. "/pkg.Service/Method"
    Metadata    requestMetadata;
    std::vector<uint8_t> requestBytes;

    // Outputs (filled by interceptors or the real call)
    Metadata    responseMetadata;
    Metadata    trailingMetadata;
    std::vector<uint8_t> responseBytes;
    Status      status;
};

// ---------------------------------------------------------------------------
// Interceptor – abstract interface
//
// Implementations override beforeSend / afterReceive to inspect or mutate
// the call context.  Return false from beforeSend to short-circuit the call.
// ---------------------------------------------------------------------------
class Interceptor {
public:
    virtual ~Interceptor() = default;

    // Called before the request is sent to the server.
    // Return false to abort the call (set ctx.status accordingly).
    virtual bool beforeSend(InterceptorContext &ctx) = 0;

    // Called after the response is received from the server.
    virtual void afterReceive(InterceptorContext &ctx) = 0;
};

// ---------------------------------------------------------------------------
// InterceptorChain – ordered list of interceptors
// ---------------------------------------------------------------------------
class InterceptorChain {
public:
    void add(std::shared_ptr<Interceptor> interceptor);

    // Execute beforeSend through all interceptors; returns false if any aborts
    bool executeBeforeSend(InterceptorContext &ctx);

    // Execute afterReceive through all interceptors (reverse order)
    void executeAfterReceive(InterceptorContext &ctx);

    size_t size() const { return interceptors_.size(); }

private:
    std::vector<std::shared_ptr<Interceptor>> interceptors_;
};

// ---------------------------------------------------------------------------
// FunctionalInterceptor – convenience wrapper using lambdas
// ---------------------------------------------------------------------------
using BeforeSendFn  = std::function<bool(InterceptorContext &)>;
using AfterReceiveFn = std::function<void(InterceptorContext &)>;

class FunctionalInterceptor : public Interceptor {
public:
    FunctionalInterceptor(BeforeSendFn beforeSend, AfterReceiveFn afterReceive);

    bool beforeSend(InterceptorContext &ctx) override;
    void afterReceive(InterceptorContext &ctx) override;

private:
    BeforeSendFn  beforeSend_;
    AfterReceiveFn afterReceive_;
};

} // namespace grpc_harmony

#endif // GRPC_HARMONY_INTERCEPTOR_H
