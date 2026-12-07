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

#include "grpc_core.h"

#include <grpc/byte_buffer.h>
#include <grpc/byte_buffer_reader.h>
#include <grpc/credentials.h>
#include <grpc/slice.h>
#include <grpc/slice_buffer.h>
#include <grpc/support/alloc.h>
#include <grpc/support/log.h>

#include <cstring>

namespace grpc_ohos {
namespace {

void MetadataToGrpcArray(const MetadataMap& md, grpc_metadata_array* arr) {
  grpc_metadata_array_init(arr);
  if (md.empty()) {
    return;
  }
  arr->count = md.size();
  arr->capacity = md.size();
  arr->metadata =
      static_cast<grpc_metadata*>(gpr_malloc(sizeof(grpc_metadata) * md.size()));
  for (size_t i = 0; i < md.size(); i++) {
    arr->metadata[i].key = grpc_slice_from_copied_string(md[i].first.c_str());
    arr->metadata[i].value =
        grpc_slice_from_copied_buffer(md[i].second.data(), md[i].second.size());
    memset(&arr->metadata[i].internal_data, 0,
           sizeof(arr->metadata[i].internal_data));
  }
}

void GrpcArrayToMetadata(const grpc_metadata_array& arr, MetadataMap* out) {
  for (size_t i = 0; i < arr.count; i++) {
    const grpc_metadata& m = arr.metadata[i];
    char* key = grpc_slice_to_c_string(m.key);
    char* value = grpc_slice_to_c_string(m.value);
    out->emplace_back(key, value);
    gpr_free(key);
    gpr_free(value);
  }
}

}  // namespace

// ── Channel ────────────────────────────────────────────────────────────────

std::shared_ptr<Channel> Channel::Create(const std::string& target,
                                         const ChannelArgs& opts,
                                         std::string* error) {
  std::vector<grpc_arg> args;
  // Keep string storage alive until grpc_channel_create copies the args.
  std::vector<std::string> strStorage;
  strStorage.reserve(4);

  auto addInt = [&args](const char* key, int value) {
    grpc_arg a;
    a.type = GRPC_ARG_INTEGER;
    a.key = const_cast<char*>(key);
    a.value.integer = value;
    args.push_back(a);
  };
  auto addStr = [&args, &strStorage](const char* key, const std::string& value) {
    strStorage.push_back(value);
    grpc_arg a;
    a.type = GRPC_ARG_STRING;
    a.key = const_cast<char*>(key);
    a.value.string = const_cast<char*>(strStorage.back().c_str());
    args.push_back(a);
  };

  if (opts.maxReceiveMessageSize != 0) {
    addInt(GRPC_ARG_MAX_RECEIVE_MESSAGE_LENGTH, opts.maxReceiveMessageSize);
  }
  if (opts.maxSendMessageSize != 0) {
    addInt(GRPC_ARG_MAX_SEND_MESSAGE_LENGTH, opts.maxSendMessageSize);
  }
  if (!opts.userAgent.empty()) {
    addStr(GRPC_ARG_PRIMARY_USER_AGENT_STRING, opts.userAgent);
  }
  if (!opts.defaultAuthority.empty()) {
    addStr(GRPC_ARG_DEFAULT_AUTHORITY, opts.defaultAuthority);
  }
  if (!opts.sslTargetNameOverride.empty()) {
    addStr(GRPC_SSL_TARGET_NAME_OVERRIDE_ARG, opts.sslTargetNameOverride);
  }
  if (opts.keepaliveTimeMs > 0) {
    addInt(GRPC_ARG_KEEPALIVE_TIME_MS, opts.keepaliveTimeMs);
    // Allow keepalive pings even without active calls and without data.
    addInt(GRPC_ARG_KEEPALIVE_PERMIT_WITHOUT_CALLS,
           opts.keepalivePermitWithoutCalls ? 1 : 0);
    addInt(GRPC_ARG_HTTP2_MAX_PINGS_WITHOUT_DATA, 0);
  }
  if (opts.keepaliveTimeoutMs > 0) {
    addInt(GRPC_ARG_KEEPALIVE_TIMEOUT_MS, opts.keepaliveTimeoutMs);
  }
  if (opts.maxConcurrentStreams > 0) {
    addInt(GRPC_ARG_MAX_CONCURRENT_STREAMS, opts.maxConcurrentStreams);
  }
  if (opts.initialReconnectBackoffMs > 0) {
    addInt(GRPC_ARG_INITIAL_RECONNECT_BACKOFF_MS, opts.initialReconnectBackoffMs);
  }
  if (opts.maxReconnectBackoffMs > 0) {
    addInt(GRPC_ARG_MAX_RECONNECT_BACKOFF_MS, opts.maxReconnectBackoffMs);
  }
  if (opts.clientIdleTimeoutMs > 0) {
    addInt(GRPC_ARG_CLIENT_IDLE_TIMEOUT_MS, opts.clientIdleTimeoutMs);
  }

  grpc_channel_args channelArgs;
  channelArgs.num_args = args.size();
  channelArgs.args = args.empty() ? nullptr : args.data();

  grpc_channel_credentials* creds = nullptr;
  if (opts.secure) {
    grpc_ssl_pem_key_cert_pair keyCert;
    keyCert.private_key =
        opts.pemPrivateKey.empty() ? nullptr : opts.pemPrivateKey.c_str();
    keyCert.cert_chain =
        opts.pemCertChain.empty() ? nullptr : opts.pemCertChain.c_str();
    const char* roots =
        opts.pemRootCerts.empty() ? nullptr : opts.pemRootCerts.c_str();
    creds = grpc_ssl_credentials_create(
        roots, (keyCert.private_key && keyCert.cert_chain) ? &keyCert : nullptr,
        nullptr, nullptr);
    if (creds == nullptr) {
      if (error) *error = "Failed to create SSL credentials (invalid PEM?)";
      return nullptr;
    }
  } else {
    creds = grpc_insecure_credentials_create();
  }

  grpc_channel* raw = grpc_channel_create(target.c_str(), creds, &channelArgs);
  grpc_channel_credentials_release(creds);
  if (raw == nullptr) {
    if (error) *error = "grpc_channel_create failed for target: " + target;
    return nullptr;
  }

  auto channel = std::shared_ptr<Channel>(new Channel());
  channel->channel_ = raw;
  channel->target_ = target;
  return channel;
}

Channel::~Channel() {
  if (channel_ != nullptr) {
    grpc_channel_destroy(channel_);
    channel_ = nullptr;
  }
}

int Channel::GetState(bool tryToConnect) {
  if (channel_ == nullptr) {
    return GRPC_CHANNEL_SHUTDOWN;
  }
  return grpc_channel_check_connectivity_state(channel_, tryToConnect ? 1 : 0);
}

// ── Call ───────────────────────────────────────────────────────────────────

Call::Call(std::shared_ptr<Channel> channel, const std::string& method,
           int64_t timeoutMs, const MetadataMap& initialMetadata,
           bool waitForReady, const std::string& host)
    : channel_(std::move(channel)) {
  grpc_metadata_array_init(&sendInitialMd_);
  grpc_metadata_array_init(&recvInitialMd_);
  grpc_metadata_array_init(&recvTrailingMd_);
  statusDetails_ = grpc_empty_slice();

  cq_ = grpc_completion_queue_create_for_pluck(nullptr);

  if (timeoutMs > 0) {
    deadline_ = gpr_time_add(gpr_now(GPR_CLOCK_REALTIME),
                             gpr_time_from_millis(timeoutMs, GPR_TIMESPAN));
  } else {
    deadline_ = gpr_inf_future(GPR_CLOCK_REALTIME);
  }

  MetadataToGrpcArray(initialMetadata, &sendInitialMd_);

  grpc_slice methodSlice = grpc_slice_from_copied_string(method.c_str());
  grpc_slice hostSlice;
  const grpc_slice* hostPtr = nullptr;
  if (!host.empty()) {
    hostSlice = grpc_slice_from_copied_string(host.c_str());
    hostPtr = &hostSlice;
  }

  call_ = grpc_channel_create_call(channel_->raw(), nullptr,
                                   GRPC_PROPAGATE_DEFAULTS, cq_, methodSlice,
                                   hostPtr, deadline_, nullptr);
  grpc_slice_unref(methodSlice);
  if (hostPtr != nullptr) {
    grpc_slice_unref(hostSlice);
  }
  if (call_ == nullptr) {
    return;
  }

  // Start the call: send initial metadata and arm the response-header recv.
  grpc_op ops[2];
  memset(ops, 0, sizeof(ops));
  ops[0].op = GRPC_OP_SEND_INITIAL_METADATA;
  ops[0].flags = waitForReady ? GRPC_INITIAL_METADATA_WAIT_FOR_READY : 0;
  ops[0].data.send_initial_metadata.count = sendInitialMd_.count;
  ops[0].data.send_initial_metadata.metadata = sendInitialMd_.metadata;
  ops[1].op = GRPC_OP_RECV_INITIAL_METADATA;
  ops[1].data.recv_initial_metadata.recv_initial_metadata = &recvInitialMd_;
  grpc_call_error err =
      grpc_call_start_batch(call_, ops, 2, reinterpret_cast<void*>(1), nullptr);
  if (err != GRPC_CALL_OK) {
    grpc_absl_log_int(GPR_ERROR, "grpc_call_start_batch(headers) error=", err);
    grpc_call_unref(call_);
    call_ = nullptr;
  }
}

Call::~Call() {
  if (call_ != nullptr) {
    if (!finished_ && !cancelled_) {
      // Complete any outstanding ops so the CQ can drain.
      grpc_call_cancel_with_status(call_, GRPC_STATUS_CANCELLED,
                                   "Call destroyed", nullptr);
    }
    grpc_call_unref(call_);
    call_ = nullptr;
  }
  if (cq_ != nullptr) {
    grpc_completion_queue_shutdown(cq_);
    // Drain remaining events (a pluck CQ also supports next()).
    for (;;) {
      grpc_event ev =
          grpc_completion_queue_next(cq_, gpr_inf_future(GPR_CLOCK_REALTIME),
                                     nullptr);
      if (ev.type == GRPC_QUEUE_SHUTDOWN) {
        break;
      }
    }
    grpc_completion_queue_destroy(cq_);
    cq_ = nullptr;
  }
  grpc_metadata_array_destroy(&sendInitialMd_);
  grpc_metadata_array_destroy(&recvInitialMd_);
  grpc_metadata_array_destroy(&recvTrailingMd_);
  grpc_slice_unref(statusDetails_);
}

void* Call::NextTag() {
  std::lock_guard<std::mutex> lock(tagMu_);
  return reinterpret_cast<void*>(nextTag_++);
}

grpc_event Call::Pluck(void* tag) {
  gpr_timespec pluckDeadline;
  if (gpr_time_cmp(deadline_, gpr_inf_future(GPR_CLOCK_REALTIME)) == 0) {
    pluckDeadline = gpr_inf_future(GPR_CLOCK_REALTIME);
  } else {
    // Small grace period beyond the call deadline so RECV_STATUS_ON_CLIENT
    // (which fires AT the deadline) can still be plucked.
    pluckDeadline =
        gpr_time_add(deadline_, gpr_time_from_seconds(5, GPR_TIMESPAN));
  }
  return grpc_completion_queue_pluck(cq_, tag, pluckDeadline, nullptr);
}

Status Call::EventToStatus(const grpc_event& ev) {
  if (ev.type == GRPC_OP_COMPLETE && ev.success) {
    return Status();
  }
  if (cancelled_) {
    return Status{GRPC_STATUS_CANCELLED, "Cancelled on client"};
  }
  if (ev.type == GRPC_QUEUE_TIMEOUT) {
    return Status{GRPC_STATUS_DEADLINE_EXCEEDED, "Deadline exceeded"};
  }
  return Status{GRPC_STATUS_INTERNAL, "gRPC operation failed"};
}

Status Call::RecvHeaders(MetadataMap* out) {
  if (call_ == nullptr) {
    return Status{GRPC_STATUS_INTERNAL, "Call not created"};
  }
  if (headersPlucked_) {
    return Status{GRPC_STATUS_INTERNAL, "Headers already received"};
  }
  headersPlucked_ = true;
  grpc_event ev = Pluck(reinterpret_cast<void*>(1));
  Status s = EventToStatus(ev);
  if (!s.ok()) {
    return s;
  }
  GrpcArrayToMetadata(recvInitialMd_, out);
  return Status();
}

Status Call::Send(const uint8_t* data, size_t len) {
  if (call_ == nullptr) {
    return Status{GRPC_STATUS_INTERNAL, "Call not created"};
  }
  grpc_slice slice = grpc_slice_from_copied_buffer(
      reinterpret_cast<const char*>(data), len);
  grpc_byte_buffer* buffer = grpc_raw_byte_buffer_create(&slice, 1);
  grpc_slice_unref(slice);

  grpc_op op;
  memset(&op, 0, sizeof(op));
  op.op = GRPC_OP_SEND_MESSAGE;
  op.data.send_message.send_message = buffer;
  void* tag = NextTag();
  grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);
  if (err != GRPC_CALL_OK) {
    grpc_byte_buffer_destroy(buffer);
    return Status{GRPC_STATUS_INTERNAL,
                  "grpc_call_start_batch(send) error=" + std::to_string(err)};
  }
  grpc_event ev = Pluck(tag);
  grpc_byte_buffer_destroy(buffer);
  return EventToStatus(ev);
}

Status Call::HalfClose() {
  if (call_ == nullptr) {
    return Status{GRPC_STATUS_INTERNAL, "Call not created"};
  }
  grpc_op op;
  memset(&op, 0, sizeof(op));
  op.op = GRPC_OP_SEND_CLOSE_FROM_CLIENT;
  void* tag = NextTag();
  grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);
  if (err != GRPC_CALL_OK) {
    return Status{GRPC_STATUS_INTERNAL,
                  "grpc_call_start_batch(close) error=" + std::to_string(err)};
  }
  grpc_event ev = Pluck(tag);
  return EventToStatus(ev);
}

Status Call::Recv(std::vector<uint8_t>* out, bool* eof) {
  *eof = false;
  if (call_ == nullptr) {
    return Status{GRPC_STATUS_INTERNAL, "Call not created"};
  }
  grpc_byte_buffer* buffer = nullptr;
  grpc_op op;
  memset(&op, 0, sizeof(op));
  op.op = GRPC_OP_RECV_MESSAGE;
  op.data.recv_message.recv_message = &buffer;
  void* tag = NextTag();
  grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);
  if (err != GRPC_CALL_OK) {
    return Status{GRPC_STATUS_INTERNAL,
                  "grpc_call_start_batch(recv) error=" + std::to_string(err)};
  }
  grpc_event ev = Pluck(tag);
  Status s = EventToStatus(ev);
  if (!s.ok()) {
    if (buffer != nullptr) {
      grpc_byte_buffer_destroy(buffer);
    }
    return s;
  }
  if (buffer == nullptr) {
    *eof = true;
    return Status();
  }
  grpc_byte_buffer_reader reader;
  if (grpc_byte_buffer_reader_init(&reader, buffer)) {
    grpc_slice slice;
    while (grpc_byte_buffer_reader_next(&reader, &slice)) {
      const uint8_t* begin = GRPC_SLICE_START_PTR(slice);
      out->insert(out->end(), begin, begin + GRPC_SLICE_LENGTH(slice));
      grpc_slice_unref(slice);
    }
    grpc_byte_buffer_reader_destroy(&reader);
  }
  grpc_byte_buffer_destroy(buffer);
  return Status();
}

Status Call::Finish(int* code, std::string* details, MetadataMap* trailing) {
  if (call_ == nullptr) {
    return Status{GRPC_STATUS_INTERNAL, "Call not created"};
  }
  if (finished_) {
    return Status{GRPC_STATUS_INTERNAL, "Call already finished"};
  }
  finished_ = true;
  grpc_op op;
  memset(&op, 0, sizeof(op));
  op.op = GRPC_OP_RECV_STATUS_ON_CLIENT;
  op.data.recv_status_on_client.trailing_metadata = &recvTrailingMd_;
  op.data.recv_status_on_client.status = &statusCode_;
  op.data.recv_status_on_client.status_details = &statusDetails_;
  void* tag = NextTag();
  grpc_call_error err = grpc_call_start_batch(call_, &op, 1, tag, nullptr);
  if (err != GRPC_CALL_OK) {
    return Status{GRPC_STATUS_INTERNAL,
                  "grpc_call_start_batch(status) error=" + std::to_string(err)};
  }
  grpc_event ev = Pluck(tag);
  if (ev.type == GRPC_QUEUE_TIMEOUT) {
    *code = GRPC_STATUS_DEADLINE_EXCEEDED;
    *details = "Deadline exceeded";
    return Status();
  }
  // Even when ev.success == 0 (cancelled / failed), the status fields are
  // populated by RECV_STATUS_ON_CLIENT — report the real RPC status.
  *code = static_cast<int>(statusCode_);
  char* detailsStr = grpc_slice_to_c_string(statusDetails_);
  *details = detailsStr != nullptr ? detailsStr : "";
  gpr_free(detailsStr);
  GrpcArrayToMetadata(recvTrailingMd_, trailing);
  return Status();
}

void Call::Cancel(int code, const std::string& details) {
  if (call_ == nullptr || cancelled_) {
    return;
  }
  cancelled_ = true;
  grpc_call_cancel_with_status(call_, static_cast<grpc_status_code>(code),
                               details.c_str(), nullptr);
}

}  // namespace grpc_ohos