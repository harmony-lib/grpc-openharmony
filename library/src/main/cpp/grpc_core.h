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
// Design notes (fixes over the grpc-openharmony reference implementation):
//  * Each Call owns a private pluck-style completion queue, so concurrent
//    RPCs never steal each other's events (the reference used one shared
//    next-style CQ per channel with a constant tag).
//  * All blocking waits happen on libuv worker threads (napi_async_work);
//    the JS thread is never blocked and no global lock is held while waiting.
//  * Initial metadata is actually sent with the call (the reference dropped it).
//  * Real cancellation via grpc_call_cancel_with_status (RST_STREAM propagates
//    to the server).
//  * grpc_init() is called exactly once at module load.

#ifndef GRPC_OHOS_CORE_H
#define GRPC_OHOS_CORE_H

#include <grpc/grpc.h>
#include <grpc/support/time.h>

#include <atomic>
#include <cstdint>
#include <memory>
#include <mutex>
#include <string>
#include <utility>
#include <vector>

namespace grpc_ohos {

using MetadataMap = std::vector<std::pair<std::string, std::string>>;

struct Status {
  int code = GRPC_STATUS_OK;
  std::string details;
  bool ok() const { return code == GRPC_STATUS_OK; }
};

struct ChannelArgs {
  bool secure = false;
  std::string pemRootCerts;
  std::string pemPrivateKey;
  std::string pemCertChain;
  int maxReceiveMessageSize = -1;
  int maxSendMessageSize = -1;
  std::string userAgent;
  std::string defaultAuthority;
  std::string sslTargetNameOverride;
  int keepaliveTimeMs = 0;
  int keepaliveTimeoutMs = 0;
  int keepalivePermitWithoutCalls = 0;
  int maxConcurrentStreams = 0;
  int initialReconnectBackoffMs = 0;
  int maxReconnectBackoffMs = 0;
  int clientIdleTimeoutMs = 0;
};

class Channel {
public:
  // Returns nullptr and fills *error on failure.
  static std::shared_ptr<Channel> Create(const std::string& target,
                                         const ChannelArgs& args,
                                         std::string* error);
  ~Channel();

  int GetState(bool tryToConnect);
  grpc_channel* raw() const { return channel_; }
  const std::string& target() const { return target_; }

private:
  Channel() = default;
  grpc_channel* channel_ = nullptr;
  std::string target_;
};

// A single gRPC call. Every method except Cancel()/accessors blocks and MUST
// only be called from a napi_async_work execute callback (worker thread).
// Methods are serialized per call by the TS layer (write queue / read loop).
class Call {
public:
  // timeoutMs <= 0 means no deadline. Starts the SEND_INITIAL_METADATA +
  // RECV_INITIAL_METADATA batch immediately. host may be empty (no override).
  Call(std::shared_ptr<Channel> channel, const std::string& method,
       int64_t timeoutMs, const MetadataMap& initialMetadata, bool waitForReady,
       const std::string& host);
  ~Call();

  bool valid() const { return call_ != nullptr; }

  // Receives the initial (response) metadata. Call exactly once.
  Status RecvHeaders(MetadataMap* out);
  // Sends one message.
  Status Send(const uint8_t* data, size_t len);
  // Half-close (END_STREAM).
  Status HalfClose();
  // Receives one message; *eof = true when the server closed its side.
  Status Recv(std::vector<uint8_t>* out, bool* eof);
  // Waits for the final status; fills trailing metadata. Call exactly once.
  Status Finish(int* code, std::string* details, MetadataMap* trailing);
  // Cancels the call; pending ops complete with failure. Non-blocking.
  void Cancel(int code, const std::string& details);

private:
  grpc_event Pluck(void* tag);
  Status EventToStatus(const grpc_event& ev);
  void* NextTag();

  std::shared_ptr<Channel> channel_;
  grpc_call* call_ = nullptr;
  grpc_completion_queue* cq_ = nullptr;
  gpr_timespec deadline_;
  grpc_metadata_array sendInitialMd_;
  grpc_metadata_array recvInitialMd_;
  grpc_metadata_array recvTrailingMd_;
  grpc_status_code statusCode_ = GRPC_STATUS_OK;
  grpc_slice statusDetails_;
  bool headersPlucked_ = false;
  bool finished_ = false;
  std::atomic<bool> cancelled_{false};
  std::mutex tagMu_;
  uint64_t nextTag_ = 2;  // tag 1 reserved for the initial headers batch
};

}  // namespace grpc_ohos

#endif  // GRPC_OHOS_CORE_H