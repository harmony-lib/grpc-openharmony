#ifndef GRPC_HARMONY_STREAM_H
#define GRPC_HARMONY_STREAM_H

#include <string>
#include <vector>
#include <memory>
#include <functional>
#include <atomic>

#include "grpc_call.h"
#include "grpc_metadata.h"
#include "grpc_status.h"

namespace grpc_harmony {

class GrpcChannel;

// ---------------------------------------------------------------------------
// StreamEvent – callback event types for async streaming
// ---------------------------------------------------------------------------
enum class StreamEventType {
    INITIAL_METADATA,
    MESSAGE,
    HALF_CLOSE,
    COMPLETE,       // trailing metadata + status received
    ERROR,
};

struct StreamEvent {
    StreamEventType type;
    std::vector<uint8_t> data;       // for MESSAGE
    Metadata           metadata;     // for INITIAL_METADATA / COMPLETE
    StatusCode         statusCode{StatusCode::OK};
    std::string        statusDetail; // for COMPLETE / ERROR
};

using StreamCallback = std::function<void(const StreamEvent &)>;

// ---------------------------------------------------------------------------
// GrpcStream – high-level streaming abstraction
//
// Usage:
//   auto stream = channel->CreateStream("/pkg.Svc/Chat", opts);
//   stream->onEvent(callback);
//   stream->start();
//   stream->sendMessage(data);
//   stream->writesDone();
//   stream->finish();
// ---------------------------------------------------------------------------
class GrpcStream {
public:
    GrpcStream(std::shared_ptr<GrpcChannel> channel,
               std::unique_ptr<GrpcCall> call);
    ~GrpcStream();

    GrpcStream(const GrpcStream &) = delete;
    GrpcStream &operator=(const GrpcStream &) = delete;

    // ── lifecycle ─────────────────────────────────────────────────────────
    // Start the stream: sends initial metadata
    Status start(const Metadata &initialMd = {});

    // Send a message to the server
    Status sendMessage(const std::vector<uint8_t> &data);

    // Signal that the client is done sending
    Status writesDone();

    // Read one message from the server (blocking)
    Status readMessage(std::vector<uint8_t> &data, bool *gotMessage);

    // Finish the stream: receive trailing metadata + status
    Status finish(Metadata *trailingMd = nullptr,
                  StatusCode *code = nullptr,
                  std::string *details = nullptr);

    // ── async event-driven API ────────────────────────────────────────────
    void onEvent(StreamCallback callback);

    // ── state ─────────────────────────────────────────────────────────────
    bool isFinished() const { return finished_.load(); }

private:
    std::shared_ptr<GrpcChannel> channel_;
    std::unique_ptr<GrpcCall>    call_;
    StreamCallback               callback_;
    std::atomic<bool>            finished_{false};
};

} // namespace grpc_harmony

#endif // GRPC_HARMONY_STREAM_H
