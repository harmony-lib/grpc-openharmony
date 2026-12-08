/*
 * Copyright (c) 2024 Shenzhen Kaihong Digital Industry Development Co., Ltd.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// gRPC C-core wrappers for the HarmonyOS NAPI bridge.
//
// Threading / stability design:
//  * All gRPC batches are started on the JS thread (grpc_call_start_batch is
//    non-blocking), so batches on one call are naturally serialized and the
//    NAPI layer never touches grpc_call from another thread.
//  * A single dedicated completion thread owns one shared "next"-style
//    completion queue and dispatches every batch completion to the callback
//    that was registered for its tag. No libuv worker thread is ever blocked
//    on network I/O, so any number of concurrent streams/calls is safe.
//  * Every pending operation holds a shared_ptr to its Call, therefore a
//    grpc_call can never be destroyed while a batch on it is still in flight.
//  * Nothing in this file calls abort()/GPR_ASSERT; failures are reported as
//    Status values and std::exception (caught by the NAPI layer).
//  * grpc_init() is called exactly once at module load.

#ifndef GRPC_OHOS_CORE_H
#define GRPC_OHOS_CORE_H

#include <grpc/grpc.h>
#include <grpc/support/time.h>

#include <atomic>
#include <cstdint>
#include <functional>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

namespace grpc_ohos {

class Channel;

using MetadataMap = std::vector<std::pair<std::string, std::string>>;

struct Status {
  int code = GRPC_STATUS_OK;
  std::string details;
  bool ok() const { return code == GRPC_STATUS_OK; }
};

// Outcome of one operation, delivered exactly once to its OpCallback.
// Holds a reference to a received message slice when the message is a single
// slice (the common case), so the bytes are copied once when handed to JS.
struct OpResult {
  Status status;                  // transport-level result of the batch
  MetadataMap metadata;           // RecvHeaders: response headers; Finish: trailers
  MetadataMap authContext;        // Finish: auth context properties of the call
  std::vector<uint8_t> message;   // Recv: message bytes (multi-slice messages)
  bool eof = false;               // Recv: server half-closed (no more messages)
  int code = GRPC_STATUS_OK;      // Finish: final gRPC status code
  std::string details;            // Finish: final gRPC status details
  grpc_slice messageSlice = grpc_empty_slice();  // Recv: single-slice message

  OpResult() = default;
  OpResult(const OpResult& other);
  OpResult(OpResult&& other) noexcept;
  OpResult& operator=(const OpResult& other);
  OpResult& operator=(OpResult&& other) noexcept;
  ~OpResult();
};

using OpCallback = std::function<void(OpResult)>;

// A started batch that has not completed yet. Owned by the completion
// service from StartBatch() until its event has been dispatched.
struct PendingOp {
  enum Type { HEADERS, SEND, CLOSE, RECV, FINISH, WATCH };
  Type type;
  std::shared_ptr<class Call> call;        // keeps the Call alive until completion
  std::shared_ptr<class Channel> channel;  // WATCH: keeps the Channel alive
  OpCallback callback;               // HEADERS may start without one
  grpc_byte_buffer* sendBuffer = nullptr;  // owned (SEND)
  grpc_byte_buffer* recvBuffer = nullptr;  // borrowed from core (RECV)
};

// One shared completion queue + one thread that dispatches completions.
class CompletionService {
 public:
  static CompletionService& Instance();

  grpc_completion_queue* cq() const { return cq_; }

  // Registers op under tag (must be called before grpc_call_start_batch).
  void Register(void* tag, PendingOp* op);
  // Removes and returns the op for tag (nullptr if unknown).
  PendingOp* Take(void* tag);

 private:
  CompletionService();
  void Run();

  grpc_completion_queue* cq_ = nullptr;
  std::mutex mu_;
  std::unordered_map<void*, PendingOp*> pending_;
};

// A channel argument typed by the caller (integer or string), passed to the
// C core by name. The core itself validates known argument names.
struct ChannelArg {
  std::string key;
  bool isString = false;
  int intValue = 0;
  std::string stringValue;
};

struct ChannelArgs {
  bool secure = false;
  std::string pemRootCerts;
  std::string pemPrivateKey;
  std::string pemCertChain;
  std::vector<ChannelArg> args;
};

class Channel : public std::enable_shared_from_this<Channel> {
 public:
  // Returns nullptr and fills *error on failure.
  static std::shared_ptr<Channel> Create(const std::string& target,
                                         const ChannelArgs& args,
                                         std::string* error);
  ~Channel();

  int GetState(bool tryToConnect);
  // Resolves with the new connectivity state once it differs from lastState,
  // or with lastState itself when timeoutMs (<= 0: never) elapses. Inline
  // completion (true) only happens when the channel is already closed.
  bool WatchState(int lastState, int64_t timeoutMs, OpCallback cb);
  // Destroys the native channel now; pending watches resolve with SHUTDOWN.
  void Close();

  grpc_channel* raw() {
    std::lock_guard<std::mutex> lock(mu_);
    return channel_;
  }
  const std::string& target() const { return target_; }

 private:
  Channel() = default;
  // Guards channel_: Close() runs on the JS thread while the completion
  // thread may read the state for a pending watch.
  std::mutex mu_;
  grpc_channel* channel_ = nullptr;
  std::string target_;
};

// A single gRPC call. Start*() methods are non-blocking and must be called on
// the JS thread; the TS layer serializes them per call (write queue / read
// loop). Each Start*() invokes its callback exactly once: either inline
// before returning (returns true) or later on the completion thread
// (returns false). Cancel() is thread-safe and non-blocking.
class Call : public std::enable_shared_from_this<Call> {
 public:
  // Factory: timeoutMs <= 0 means no deadline. Immediately starts the
  // SEND_INITIAL_METADATA + RECV_INITIAL_METADATA batch. Returns nullptr and
  // fills *error on failure. `metadata` values are raw bytes (already
  // base64-decoded for `-bin` keys). `initialFlags` is the GRPC_OP_SEND_INITIAL_METADATA
  // flags (GRPC_INITIAL_METADATA_*).
  static std::shared_ptr<Call> Create(std::shared_ptr<Channel> channel,
                                      const std::string& method, int64_t timeoutMs,
                                      const MetadataMap& metadata,
                                      const std::string& host,
                                      uint32_t initialFlags,
                                      std::string* error);
  ~Call();

  bool StartRecvHeaders(OpCallback cb);                  // result.metadata
  // `data` is copied before returning: it only needs to stay valid during
  // the call. `closeAfter` sends SEND_CLOSE_FROM_CLIENT in the same batch.
  bool StartSend(const uint8_t* data, size_t len, bool closeAfter, OpCallback cb);
  bool StartHalfClose(OpCallback cb);
  bool StartRecv(OpCallback cb);                         // result.message / eof
  bool StartFinish(OpCallback cb);                       // result.code/details/metadata
  void Cancel(int code, const std::string& details);
  // Copies the auth context properties (name, value) into `out`. Returns
  // false if the call is not bound to a transport yet. JS thread only.
  bool GetAuthContext(MetadataMap* out);

 private:
  friend class CompletionService;

  explicit Call(std::shared_ptr<Channel> channel);
  void Construct(const std::string& method, int64_t timeoutMs,
                 const MetadataMap& initialMetadata, const std::string& host,
                 uint32_t initialFlags, std::string* error);
  bool valid() const { return call_ != nullptr; }
  bool StartBatch(grpc_op* ops, size_t n, PendingOp* op);
  bool FailInline(PendingOp* op, int code, const std::string& details);
  static void Complete(PendingOp* op, int success);  // completion thread

  std::shared_ptr<Channel> channel_;
  grpc_call* call_ = nullptr;
  grpc_metadata_array sendInitialMd_;
  grpc_metadata_array recvInitialMd_;
  grpc_metadata_array recvTrailingMd_;
  grpc_status_code statusCode_ = GRPC_STATUS_OK;
  grpc_slice statusDetails_;

  std::mutex mu_;  // guards the fields below
  bool headersDone_ = false;
  bool headersRequested_ = false;
  OpResult headersResult_;
  OpCallback headersCallback_;
  bool finishStarted_ = false;

  std::atomic<bool> cancelled_{false};
  std::atomic<bool> finished_{false};  // final status has been received
};

}  // namespace grpc_ohos

#endif  // GRPC_OHOS_CORE_H