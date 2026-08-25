#ifndef GRPC_HARMONY_CALL_H
#define GRPC_HARMONY_CALL_H

#include <string>
#include <vector>
#include <memory>
#include <functional>

#include <grpc/grpc.h>

#include "grpc_status.h"
#include "grpc_metadata.h"

namespace grpc_harmony {

class GrpcChannel;

// ---------------------------------------------------------------------------
// CallOptions – per-call overrides
// ---------------------------------------------------------------------------
struct CallOptions {
    int32_t  timeoutMs{-1};          // -1 = use channel default
    Metadata initialMetadata;        // extra headers to send
    bool     waitForReady{false};    // queue call if channel not ready
};

// ---------------------------------------------------------------------------
// GrpcCall – wraps a single grpc_call* lifecycle
//
// Supports:
//   • Unary  (send + recv)
//   • Client-streaming  (send many + recv one)
//   • Server-streaming  (send one + recv many)
//   • Bidi-streaming    (send many + recv many)
// ---------------------------------------------------------------------------
class GrpcCall {
public:
    GrpcCall(std::shared_ptr<GrpcChannel> channel,
             grpc_call *call,
             grpc_completion_queue *cq);
    ~GrpcCall();

    GrpcCall(const GrpcCall &) = delete;
    GrpcCall &operator=(const GrpcCall &) = delete;

    // ── unary helpers ─────────────────────────────────────────────────────
    Status unaryCall(const std::vector<uint8_t> &request,
                     std::vector<uint8_t> &response,
                     Metadata *recvInitialMd = nullptr,
                     Metadata *recvTrailingMd = nullptr);

    // ── streaming send ────────────────────────────────────────────────────
    // Send initial metadata (must be first op)
    Status sendInitialMetadata(const Metadata &md);
    // Send a single message
    Status sendMessage(const std::vector<uint8_t> &data, bool writeOptions = false);
    // Half-close: signal no more messages from client
    Status sendClose();

    // ── streaming receive ─────────────────────────────────────────────────
    // Receive initial metadata from server
    Status recvInitialMetadata(Metadata &md);
    // Receive one message; returns false on EOF
    Status recvMessage(std::vector<uint8_t> &data, bool *gotMessage);
    // Receive trailing metadata + status (end of call)
    Status recvTrailingMetadata(Metadata &md, StatusCode *code, std::string *details);

    // ── raw access ────────────────────────────────────────────────────────
    grpc_call *raw() const { return call_; }

private:
    std::shared_ptr<GrpcChannel> channel_;
    grpc_call *call_{nullptr};
    grpc_completion_queue *cq_{nullptr};
};

} // namespace grpc_harmony

#endif // GRPC_HARMONY_CALL_H
