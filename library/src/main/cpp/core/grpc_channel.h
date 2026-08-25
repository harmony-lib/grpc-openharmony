#ifndef GRPC_HARMONY_CHANNEL_H
#define GRPC_HARMONY_CHANNEL_H

#include <string>
#include <memory>
#include <mutex>
#include <map>

#include <grpc/grpc.h>

#include "grpc_credentials.h"
#include "grpc_interceptor.h"

namespace grpc_harmony {

class GrpcCall;

// ---------------------------------------------------------------------------
// ChannelOptions – key-value pairs passed to grpc_channel_create
// ---------------------------------------------------------------------------
struct ChannelOptions {
    int32_t  defaultTimeoutMs{10000};
    bool     enableRetry{true};
    int32_t  maxReceiveMessageSize{-1};   // -1 = default
    int32_t  maxSendMessageSize{-1};
    std::string userAgentPrefix;
    // Additional raw options (key → value as string)
    std::map<std::string, std::string> rawOptions;
};

// ---------------------------------------------------------------------------
// GrpcChannel – wraps a grpc_channel* with connection management
// ---------------------------------------------------------------------------
class GrpcChannel : public std::enable_shared_from_this<GrpcChannel> {
public:
    // Factory
    static std::shared_ptr<GrpcChannel> Create(
        const std::string &target,
        const ChannelCredentials &creds,
        const ChannelOptions &options = {},
        std::shared_ptr<InterceptorChain> interceptors = nullptr);

    ~GrpcChannel();

    GrpcChannel(const GrpcChannel &) = delete;
    GrpcChannel &operator=(const GrpcChannel &) = delete;

    // ── state ─────────────────────────────────────────────────────────────
    // Returns current connectivity state (idle / connecting / ready / …)
    grpc_connectivity_state getState(bool tryToConnect = false);

    // Blocks until state changes or deadline expires; returns new state
    grpc_connectivity_state waitForStateChange(
        grpc_connectivity_state lastObserved,
        int32_t timeoutMs);

    // ── call creation ─────────────────────────────────────────────────────
    // Create a new call handle for the given method
    std::unique_ptr<GrpcCall> CreateCall(
        const std::string &method,
        int32_t timeoutMs = -1);

    // ── info ──────────────────────────────────────────────────────────────
    const std::string &target() const { return target_; }
    const ChannelOptions &options() const { return options_; }

    // ── interceptor access ────────────────────────────────────────────────
    std::shared_ptr<InterceptorChain> interceptors() const { return interceptors_; }

    // ── raw access (for advanced use) ─────────────────────────────────────
    grpc_channel *raw() const { return channel_; }
    grpc_completion_queue *cq() const { return cq_; }

private:
    GrpcChannel(const std::string &target,
                grpc_channel *channel,
                grpc_completion_queue *cq,
                const ChannelOptions &options,
                std::shared_ptr<InterceptorChain> interceptors);

    std::string target_;
    grpc_channel *channel_{nullptr};
    grpc_completion_queue *cq_{nullptr};
    ChannelOptions options_;
    std::shared_ptr<InterceptorChain> interceptors_;
    mutable std::mutex mu_;
};

} // namespace grpc_harmony

#endif // GRPC_HARMONY_CHANNEL_H
