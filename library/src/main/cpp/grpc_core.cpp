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
#include <grpc/support/alloc.h>
#include <grpc/support/log.h>

#include <deque>
#include <cstring>
#include <new>
#include <thread>

namespace grpc_ohos {
namespace {

void MetadataToGrpcArray(const MetadataMap& md, grpc_metadata_array* arr) {
  grpc_metadata_array_init(arr);
  if (md.empty()) {
    return;
  }
  arr->capacity = md.size();
  arr->metadata = static_cast<grpc_metadata*>(
      gpr_malloc(sizeof(grpc_metadata) * md.size()));
  if (arr->metadata == nullptr) {
    throw std::bad_alloc();
  }
  for (size_t i = 0; i < md.size(); i++) {
    arr->metadata[i].key = grpc_slice_from_copied_string(md[i].first.c_str());
    arr->metadata[i].value =
        grpc_slice_from_copied_buffer(md[i].second.data(), md[i].second.size());
    memset(&arr->metadata[i].internal_data, 0,
           sizeof(arr->metadata[i].internal_data));
    arr->count = i + 1;
  }
}

void GrpcArrayToMetadata(const grpc_metadata_array& arr, MetadataMap* out) {
  out->reserve(out->size() + arr.count);
  for (size_t i = 0; i < arr.count; i++) {
    const grpc_metadata& m = arr.metadata[i];
    char* key = grpc_slice_to_c_string(m.key);
    char* value = grpc_slice_to_c_string(m.value);
    if (key != nullptr && value != nullptr) {
      out->emplace_back(key, value);
    }
    gpr_free(key);
    gpr_free(value);
  }
}

void DestroyBuffer(grpc_byte_buffer* buffer) {
  if (buffer != nullptr) {
    grpc_byte_buffer_destroy(buffer);
  }
}

}  // namespace

// ── CompletionService ─────────────────────────────────────────────────────

CompletionService& CompletionService::Instance() {
  // Intentionally leaked: the completion thread runs for the whole process
  // lifetime, so no destructor ever races with it at exit.
  static CompletionService* instance = new CompletionService();
  return *instance;
}

CompletionService::CompletionService() {
  cq_ = grpc_completion_queue_create_for_next(nullptr);
  std::thread(&CompletionService::Run, this).detach();
}

void CompletionService::Register(void* tag, PendingOp* op) {
  std::lock_guard<std::mutex> lock(mu_);
  pending_[tag] = op;
}

PendingOp* CompletionService::Take(void* tag) {
  std::lock_guard<std::mutex> lock(mu_);
  auto it = pending_.find(tag);
  if (it == pending_.end()) {
    return nullptr;
  }
  PendingOp* op = it->second;
  pending_.erase(it);
  return op;
}

void CompletionService::Run() {
  for (;;) {
    grpc_event ev = grpc_completion_queue_next(
        cq_, gpr_inf_future(GPR_CLOCK_REALTIME), nullptr);
    if (ev.type == GRPC_QUEUE_SHUTDOWN) {
      return;  // the CQ is never shut down; kept for completeness
    }
    PendingOp* op = ev.type == GRPC_OP_COMPLETE ? Take(ev.tag) : nullptr;
    if (op == nullptr) {
      continue;
    }
    if (op->type == PendingOp::WATCH) {
      // Connectivity watch: the new (or unchanged, on deadline) state is the
      // result. A failure here can only mean the queue/channel is shutting
      // down, which is reported as SHUTDOWN as well.
      OpResult r;
      r.code = ev.success ? op->state : GRPC_CHANNEL_SHUTDOWN;
      try {
        if (op->callback) {
          op->callback(r);
        }
      } catch (...) {
        grpc_absl_log_int(GPR_ERROR, "grpc_ohos: watch dispatch failed", 0);
      }
      delete op;
      continue;
    }
    // Dispatching must never let an exception escape: that would terminate
    // the completion thread and stall every later RPC.
    try {
      Call::Complete(op, ev.success ? 1 : 0);
    } catch (...) {
      grpc_absl_log_int(GPR_ERROR, "grpc_ohos: completion dispatch failed", 0);
    }
    delete op;
  }
}

// ── Channel ────────────────────────────────────────────────────────────────

std::shared_ptr<Channel> Channel::Create(const std::string& target,
                                         const ChannelArgs& opts,
                                         std::string* error) {
  if (target.empty()) {
    if (error) *error = "gRPC target must not be empty";
    return nullptr;
  }

  std::vector<grpc_arg> args;
  // Deque: string addresses stay valid across insertions until
  // grpc_channel_create has copied the args.
  std::deque<std::string> strStorage;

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
  Close();
}

void Channel::Close() {
  if (channel_ != nullptr) {
    // In-flight calls hold their own references to the channel stack, and
    // pending watches complete with GRPC_CHANNEL_SHUTDOWN.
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

bool Channel::WatchState(int lastState, int64_t timeoutMs, OpCallback cb) {
  auto* op = new PendingOp();
  op->type = PendingOp::WATCH;
  op->channel = shared_from_this();
  op->callback = std::move(cb);
  if (channel_ == nullptr) {
    OpResult r;
    r.status = Status{GRPC_STATUS_INTERNAL, "Channel has been closed"};
    if (op->callback) {
      op->callback(r);
    }
    delete op;
    return true;
  }
  gpr_timespec deadline =
      timeoutMs > 0
          ? gpr_time_add(gpr_now(GPR_CLOCK_REALTIME),
                         gpr_time_from_millis(timeoutMs, GPR_TIMESPAN))
          : gpr_inf_future(GPR_CLOCK_REALTIME);
  void* tag = static_cast<void*>(op);
  CompletionService::Instance().Register(tag, op);
  // The completion thread reads op->state only after the event is published;
  // core writes it before publishing.
  grpc_channel_watch_connectivity_state(
      channel_, static_cast<grpc_connectivity_state>(lastState), deadline,
      CompletionService::Instance().cq(), tag);
  return false;
}

// ── Call ───────────────────────────────────────────────────────────────────

std::shared_ptr<Call> Call::Create(std::shared_ptr<Channel> channel,
                                   const std::string& method, int64_t timeoutMs,
                                   const MetadataMap& initialMetadata,
                                   bool waitForReady, const std::string& host,
                                   std::string* error) {
  if (!channel || channel->raw() == nullptr) {
    if (error) *error = "Channel has been closed";
    return nullptr;
  }
  if (method.empty() || method[0] != '/') {
    if (error) *error = "gRPC method path must start with '/': " + method;
    return nullptr;
  }

  std::shared_ptr<Call> call(new Call(std::move(channel)));
  call->Construct(method, timeoutMs, initialMetadata, waitForReady, host, error);
  if (!call->valid()) {
    return nullptr;
  }
  return call;
}

Call::Call(std::shared_ptr<Channel> channel) : channel_(std::move(channel)) {
  grpc_metadata_array_init(&sendInitialMd_);
  grpc_metadata_array_init(&recvInitialMd_);
  grpc_metadata_array_init(&recvTrailingMd_);
  statusDetails_ = grpc_empty_slice();
}

void Call::Construct(const std::string& method, int64_t timeoutMs,
                     const MetadataMap& initialMetadata, bool waitForReady,
                     const std::string& host, std::string* error) {
  gpr_timespec deadline;
  if (timeoutMs > 0) {
    deadline = gpr_time_add(gpr_now(GPR_CLOCK_REALTIME),
                            gpr_time_from_millis(timeoutMs, GPR_TIMESPAN));
  } else {
    deadline = gpr_inf_future(GPR_CLOCK_REALTIME);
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
                                   GRPC_PROPAGATE_DEFAULTS,
                                   CompletionService::Instance().cq(),
                                   methodSlice, hostPtr, deadline, nullptr);
  grpc_slice_unref(methodSlice);
  if (hostPtr != nullptr) {
    grpc_slice_unref(hostSlice);
  }
  if (call_ == nullptr) {
    if (error) *error = "grpc_channel_create_call failed";
    return;
  }

  // Start the call: send initial metadata and arm the response-header recv.
  // The completion is stored inside the Call and handed to whichever
  // StartRecvHeaders() call comes first (or later).
  auto* op = new PendingOp();
  op->type = PendingOp::HEADERS;
  op->call = shared_from_this();

  grpc_op ops[2];
  memset(ops, 0, sizeof(ops));
  ops[0].op = GRPC_OP_SEND_INITIAL_METADATA;
  ops[0].flags = waitForReady ? GRPC_INITIAL_METADATA_WAIT_FOR_READY : 0;
  ops[0].data.send_initial_metadata.count = sendInitialMd_.count;
  ops[0].data.send_initial_metadata.metadata = sendInitialMd_.metadata;
  ops[1].op = GRPC_OP_RECV_INITIAL_METADATA;
  ops[1].data.recv_initial_metadata.recv_initial_metadata = &recvInitialMd_;
  if (!StartBatch(ops, 2, op)) {
    grpc_absl_log_int(GPR_ERROR, "grpc_call_start_batch(headers) failed", 0);
    FailInline(op, GRPC_STATUS_INTERNAL, "Failed to start gRPC call (invalid metadata?)");
    if (error) *error = "grpc_call_start_batch(headers) failed";
    grpc_call_unref(call_);
    call_ = nullptr;
  }
}

Call::~Call() {
  if (call_ != nullptr) {
    // Only reachable when no batch is in flight (pending ops hold a
    // shared_ptr to this Call), so an unref is all that is needed.
    grpc_call_cancel_with_status(call_, GRPC_STATUS_CANCELLED, "Call destroyed",
                                 nullptr);
    grpc_call_unref(call_);
    call_ = nullptr;
  }
  grpc_metadata_array_destroy(&sendInitialMd_);
  grpc_metadata_array_destroy(&recvInitialMd_);
  grpc_metadata_array_destroy(&recvTrailingMd_);
  grpc_slice_unref(statusDetails_);
}

bool Call::StartBatch(grpc_op* ops, size_t n, PendingOp* op) {
  void* tag = static_cast<void*>(op);
  CompletionService& svc = CompletionService::Instance();
  svc.Register(tag, op);
  grpc_call_error err = grpc_call_start_batch(call_, ops, n, tag, nullptr);
  if (err != GRPC_CALL_OK) {
    svc.Take(tag);
    grpc_absl_log_int(GPR_ERROR, "grpc_call_start_batch error=", err);
    return false;
  }
  return true;
}

// Reports a synchronous failure for an op that could not be started: invokes
// its callback (if any) right away and frees the op.
bool Call::FailInline(PendingOp* op, int code, const std::string& details) {
  OpResult r;
  r.status = Status{code, details};
  OpCallback cb = op->callback;
  if (op->type == PendingOp::HEADERS) {
    std::lock_guard<std::mutex> lock(mu_);
    headersResult_ = r;
    headersDone_ = true;
    cb = headersCallback_;
    headersCallback_ = nullptr;
  }
  DestroyBuffer(op->sendBuffer);
  DestroyBuffer(op->recvBuffer);
  delete op;
  if (cb) {
    cb(r);
  }
  return true;
}

// Completion thread. Reads core-owned output fields only after the batch
// event has been published (core fills them before publishing the event).
void Call::Complete(PendingOp* op, int success) {
  OpCallback cb = op->callback;
  OpResult r;
  switch (op->type) {
    case PendingOp::HEADERS: {
      if (success) {
        GrpcArrayToMetadata(op->call->recvInitialMd_, &r.metadata);
      } else {
        r.status = op->call->cancelled_.load()
                       ? Status{GRPC_STATUS_CANCELLED, "Cancelled on client"}
                       : Status{GRPC_STATUS_INTERNAL, "gRPC operation failed"};
      }
      // Hand the result to a pending StartRecvHeaders(), or keep it until
      // one arrives.
      std::lock_guard<std::mutex> lock(op->call->mu_);
      op->call->headersResult_ = r;
      op->call->headersDone_ = true;
      cb = op->call->headersCallback_;
      op->call->headersCallback_ = nullptr;
      break;
    }
    case PendingOp::SEND:
      DestroyBuffer(op->sendBuffer);
      break;
    case PendingOp::CLOSE:
      break;
    case PendingOp::RECV: {
      if (!success) {
        DestroyBuffer(op->recvBuffer);
        r.status = op->call->cancelled_.load()
                       ? Status{GRPC_STATUS_CANCELLED, "Cancelled on client"}
                       : Status{GRPC_STATUS_INTERNAL, "gRPC operation failed"};
        break;
      }
      if (op->recvBuffer == nullptr) {
        r.eof = true;  // server half-closed
        break;
      }
      grpc_byte_buffer_reader reader;
      if (grpc_byte_buffer_reader_init(&reader, op->recvBuffer)) {
        grpc_slice slice;
        while (grpc_byte_buffer_reader_next(&reader, &slice)) {
          const uint8_t* begin = GRPC_SLICE_START_PTR(slice);
          r.message.insert(r.message.end(), begin, begin + GRPC_SLICE_LENGTH(slice));
          grpc_slice_unref(slice);
        }
        grpc_byte_buffer_reader_destroy(&reader);
      }
      DestroyBuffer(op->recvBuffer);
      break;
    }
    case PendingOp::FINISH: {
      // RECV_STATUS_ON_CLIENT reports the real RPC status even when the
      // batch itself completes with success == 0 (cancelled / deadline).
      int code = op->call->statusCode_;
      if (!success && code == GRPC_STATUS_OK) {
        code = op->call->cancelled_.load() ? GRPC_STATUS_CANCELLED
                                           : GRPC_STATUS_INTERNAL;
      }
      r.code = code;
      char* details = grpc_slice_to_c_string(op->call->statusDetails_);
      if (details != nullptr) {
        r.details = details;
        gpr_free(details);
      }
      GrpcArrayToMetadata(op->call->recvTrailingMd_, &r.metadata);
      break;
    }
    case PendingOp::WATCH:
      break;  // handled by CompletionService::Run
  }
  if (cb) {
    cb(r);
  }
}

bool Call::StartRecvHeaders(OpCallback cb) {
  std::unique_lock<std::mutex> lock(mu_);
  if (headersDone_) {
    OpResult r = headersResult_;
    lock.unlock();
    if (cb) {
      cb(r);
    }
    return true;
  }
  if (headersRequested_) {
    lock.unlock();
    if (cb) {
      OpResult r;
      r.status = Status{GRPC_STATUS_INTERNAL, "Headers already requested"};
      cb(r);
    }
    return true;
  }
  headersRequested_ = true;
  headersCallback_ = std::move(cb);
  return false;
}

bool Call::StartSend(const uint8_t* data, size_t len, OpCallback cb) {
  auto* op = new PendingOp();
  op->type = PendingOp::SEND;
  op->call = shared_from_this();
  op->callback = std::move(cb);

  grpc_slice slice = grpc_slice_from_copied_buffer(
      reinterpret_cast<const char*>(data), len);
  op->sendBuffer = grpc_raw_byte_buffer_create(&slice, 1);
  grpc_slice_unref(slice);
  if (op->sendBuffer == nullptr) {
    return FailInline(op, GRPC_STATUS_RESOURCE_EXHAUSTED,
                      "Failed to allocate message buffer");
  }

  grpc_op o;
  memset(&o, 0, sizeof(o));
  o.op = GRPC_OP_SEND_MESSAGE;
  o.data.send_message.send_message = op->sendBuffer;
  if (!StartBatch(&o, 1, op)) {
    return FailInline(op, GRPC_STATUS_INTERNAL, "grpc_call_start_batch(send) failed");
  }
  return false;
}

bool Call::StartHalfClose(OpCallback cb) {
  auto* op = new PendingOp();
  op->type = PendingOp::CLOSE;
  op->call = shared_from_this();
  op->callback = std::move(cb);

  grpc_op o;
  memset(&o, 0, sizeof(o));
  o.op = GRPC_OP_SEND_CLOSE_FROM_CLIENT;
  if (!StartBatch(&o, 1, op)) {
    return FailInline(op, GRPC_STATUS_INTERNAL, "grpc_call_start_batch(close) failed");
  }
  return false;
}

bool Call::StartRecv(OpCallback cb) {
  auto* op = new PendingOp();
  op->type = PendingOp::RECV;
  op->call = shared_from_this();
  op->callback = std::move(cb);

  grpc_op o;
  memset(&o, 0, sizeof(o));
  o.op = GRPC_OP_RECV_MESSAGE;
  o.data.recv_message.recv_message = &op->recvBuffer;
  if (!StartBatch(&o, 1, op)) {
    return FailInline(op, GRPC_STATUS_INTERNAL, "grpc_call_start_batch(recv) failed");
  }
  return false;
}

bool Call::StartFinish(OpCallback cb) {
  {
    std::lock_guard<std::mutex> lock(mu_);
    if (finishStarted_) {
      OpResult r;
      r.status = Status{GRPC_STATUS_INTERNAL, "Finish already requested"};
      if (cb) {
        cb(r);
      }
      return true;
    }
    finishStarted_ = true;
  }

  auto* op = new PendingOp();
  op->type = PendingOp::FINISH;
  op->call = shared_from_this();
  op->callback = std::move(cb);

  grpc_op o;
  memset(&o, 0, sizeof(o));
  o.op = GRPC_OP_RECV_STATUS_ON_CLIENT;
  o.data.recv_status_on_client.trailing_metadata = &recvTrailingMd_;
  o.data.recv_status_on_client.status = &statusCode_;
  o.data.recv_status_on_client.status_details = &statusDetails_;
  if (!StartBatch(&o, 1, op)) {
    return FailInline(op, GRPC_STATUS_INTERNAL, "grpc_call_start_batch(status) failed");
  }
  return false;
}

void Call::Cancel(int code, const std::string& details) {
  if (call_ == nullptr || cancelled_.exchange(true)) {
    return;
  }
  grpc_call_cancel_with_status(call_, static_cast<grpc_status_code>(code),
                               details.c_str(), nullptr);
}

}  // namespace grpc_ohos