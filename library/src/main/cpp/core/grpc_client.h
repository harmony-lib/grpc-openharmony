#ifndef GRPC_HARMONY_CLIENT_H
#define GRPC_HARMONY_CLIENT_H

#include <string>
#include <memory>
#include <map>

#include "grpc_channel.h"
#include "grpc_call.h"
#include "grpc_stream.h"
#include "grpc_credentials.h"
#include "grpc_interceptor.h"

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// GrpcClient – top-level convenience façade
//
// Typical usage:
//   auto client = GrpcClient::Builder("192.168.1.100:8088")
//       .withCredentials(ChannelCredentials::Insecure())
//       .withDefaultTimeout(5000)
//       .addInterceptor(myInterceptor)
//       .build();
//
//   // Unary
//   auto resp = client->unaryCall("/pkg.Svc/Add", reqBytes, &status);
//
//   // Streaming
//   auto stream = client->createStream("/pkg.Svc/Chat");
// ---------------------------------------------------------------------------
class GrpcClient {
public:
    // ── Builder ───────────────────────────────────────────────────────────
    class Builder {
    public:
        explicit Builder(const std::string &target);

        Builder &withCredentials(ChannelCredentials creds);
        Builder &withDefaultTimeout(int32_t ms);
        Builder &withChannelOptions(const ChannelOptions &opts);
        Builder &addInterceptor(std::shared_ptr<Interceptor> interceptor);
        Builder &withMaxReceiveMessageSize(int32_t bytes);
        Builder &withMaxSendMessageSize(int32_t bytes);
        Builder &withUserAgent(const std::string &ua);

        std::shared_ptr<GrpcClient> build();

    private:
        std::string target_;
        ChannelCredentials *creds_{nullptr};
        ChannelOptions options_;
        std::shared_ptr<InterceptorChain> interceptors_;
    };

    ~GrpcClient() = default;

    // ── unary call ────────────────────────────────────────────────────────
    std::vector<uint8_t> unaryCall(
        const std::string &method,
        const std::vector<uint8_t> &request,
        Status *outStatus = nullptr,
        const CallOptions &opts = {},
        Metadata *outTrailingMd = nullptr);

    // ── streaming ─────────────────────────────────────────────────────────
    std::unique_ptr<GrpcStream> createStream(
        const std::string &method,
        const CallOptions &opts = {});

    // ── channel access ────────────────────────────────────────────────────
    std::shared_ptr<GrpcChannel> channel() const { return channel_; }

    // ── shutdown ──────────────────────────────────────────────────────────
    void shutdown();

private:
    GrpcClient(std::shared_ptr<GrpcChannel> channel);

    std::shared_ptr<GrpcChannel> channel_;
};

} // namespace grpc_harmony

#endif // GRPC_HARMONY_CLIENT_H
