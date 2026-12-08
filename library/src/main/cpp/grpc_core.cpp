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
#include <grpc/grpc_security.h>
#include <grpc/slice.h>
#include <grpc/support/alloc.h>
#include <grpc/support/log.h>

#include <cstring>
#include <deque>
#include <new>
#include <thread>
#include <utility>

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

// GPR_ERROR expands to (file, line, severity).
void LogError(const char* message) { grpc_absl_log(GPR_ERROR, message); }

}  // namespace

// ── OpResult ───────────────────────────────────────────────────────────────
// The message slice is reference counted: copies take a reference so every
// OpResult owns exactly one, moves hand it over, and the destructor releases
// it. An empty slice is static and ref/unref are no-ops on it.

OpResult::OpResult(const OpResult& other)
    : status(other.status),
      metadata(other.metadata),
      authContext(other.authContext),
      message(other.message),
      eof(other.eof),
      code(other.code),
      details(other.details),
      messageSlice(grpc_slice_ref(other.messageSlice)) {}

OpResult::OpResult(OpResult&& other) noexcept
    : status(std::move(other.status)),
      metadata(std::move(other.metadata)),
      authContext(std::move(other.authContext)),
      message(std::move(other.message)),
      eof(other.eof),
      code(other.code),
      details(std::move(other.details)),
      messageSlice(other.messageSlice) {
  other.messageSlice = grpc_empty_slice();
}

OpResult& OpResult::operator=(const OpResult& other) {
  if (this != &other) {
    OpResult copy(other);
    *this = std::move(copy);
  }
  return *this;
}

OpResult& OpResult::operator=(OpResult&& other) noexcept {
  if (this != &other) {
    grpc_slice_unref(messageSlice);
    status = std::move(other.status);
    metadata = std::move(other.metadata);
    authContext = std::move(other.authContext);
    message = std::move(other.message);
    eof = other.eof;
    code = other.code;
    details = std::move(other.details);
    messageSlice = other.messageSlice;
    other.messageSlice = grpc_empty_slice();
  }
  return *this;
}

OpResult::~OpResult() { grpc_slice_unref(messageSlice); }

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
      // result. The C core has no output parameter for the new state, so it
      // is read back here; grpc_channel_check_connectivity_state is
      // thread-safe and try_to_connect = 0 never starts connecting.
      OpResult r;
      r.code = ev.success ? op->channel->GetState(false) : GRPC_CHANNEL_SHUTDOWN;
      try {
        if (op->callback) {
          op->callback(std::move(r));
        }
      } catch (...) {
        LogError("grpc_ohos: watch dispatch failed");
      }
      delete op;
      continue;
    }
    // Dispatching must never let an exception escape: that would terminate
    // the completion thread and stall every later RPC.
    try {
      Call::Complete(op, ev.success ? 1 : 0);
    } catch (...) {
      LogError("grpc_ohos: completion dispatch failed");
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

  auto addInt = [&args](const std::string& key, int value) {
    grpc_arg a;
    a.type = GRPC_ARG_INTEGER;
    a.key = const_cast<char*>(key.c_str());
    a.value.integer = value;
    args.push_back(a);
  };
  auto addStr = [&args, &strStorage](const std::string& key,
                                     const std::string& value) {
    strStorage.push_back(value);
    grpc_arg a;
    a.type = GRPC_ARG_STRING;
    a.key = const_cast<char*>(key.c_str());
    a.value.string = const_cast<char*>(strStorage.back().c_str());
    args.push_back(a);
  };

  // Channel options are passed through by name; the C core validates the
  // known argument names and ignores the ones it does not know.
  for (const ChannelArg& arg : opts.args) {
    if (arg.key.empty()) {
      continue;
    }
    if (arg.isString) {
      addStr(arg.key, arg.stringValue);
    } else {
      addInt(arg.key, arg.intValue);
    }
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
  grpc_channel* channel = nullptr;
  {
    std::lock_guard<std::mutex> lock(mu_);
    channel = channel_;
    channel_ = nullptr;
  }
  if (channel != nullptr) {
    // In-flight calls hold their own references to the channel stack, and
    // pending watches complete with GRPC_CHANNEL_SHUTDOWN.
    grpc_channel_destroy(channel);
  }
}

int Channel::GetState(bool tryToConnect) {
  grpc_channel* channel = raw();
  if (channel == nullptr) {
    return GRPC_CHANNEL_SHUTDOWN;
  }
  return grpc_channel_check_connectivity_state(channel, tryToConnect ? 1 : 0);
}

bool Channel::WatchState(int lastState, int64_t timeoutMs, OpCallback cb) {
  auto* op = new PendingOp();
  op->type = PendingOp::WATCH;
  op->channel = shared_from_this();
  op->callback = std::move(cb);
  grpc_channel* channel = raw();
  if (channel == nullptr) {
    OpResult r;
    r.status = Status{GRPC_STATUS_INTERNAL, "Channel has been shut down"};
    if (op->callback) {
      op->callback(std::move(r));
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
  grpc_channel_watch_connectivity_state(
      channel, static_cast<grpc_connectivity_state>(lastState), deadline,
      CompletionService::Instance().cq(), tag);
  return false;
}

// ── Call ───────────────────────────────────────────────────────────────────

std::shared_ptr<Call> Call::Create(std::shared_ptr<Channel> channel,
                                    const std::string& method, int64_t timeoutMs,
                                    const MetadataMap& initialMetadata,
                                    const std::string& host,
                                    uint32_t initialFlags,
                                    std::string* error) {
  if (!channel || channel->raw() == nullptr) {
    if (error) *error = "Channel has been shut down";
    return nullptr;
  }
  if (method.empty() || method[0] != '/') {
    if (error) *error = "gRPC method path must start with '/': " + method;
    return nullptr;
  }

  std::shared_ptr<Call> call(new Call(std::move(channel)));
  call->Construct(method, timeoutMs, initialMetadata, host, initialFlags, error);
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
                     const MetadataMap& initialMetadata, const std::string& host,
                     uint32_t initialFlags, std::string* error) {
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
  ops[0].flags = initialFlags;
  ops[0].data.send_initial_metadata.count = sendInitialMd_.count;
  ops[0].data.send_initial_metadata.metadata = sendInitialMd_.metadata;
  ops[1].op = GRPC_OP_RECV_INITIAL_METADATA;
  ops[1].data.recv_initial_metadata.recv_initial_metadata = &recvInitialMd_;
  if (!StartBatch(ops, 2, op)) {
    LogError("grpc_ohos: grpc_call_start_batch(headers) failed");
    FailInline(op, GRPC_STATUS_INTERNAL, "Failed to start gRPC call (invalid metadata?)");
    if (error) *error = "grpc_call_start_batch(headers) failed";
    grpc_call_unref(call_);
    call_ = nullptr;
  }
}

Call::~Call() {
  if (call_ != nullptr) {
    // Only reachable when no batch is in flight (pending ops hold a
    // shared_ptr to this Call), so an unref is all that is needed for a
    // call that already has its final status.
    if (!finished_.load()) {
      grpc_call_cancel_with_status(call_, GRPC_STATUS_CANCELLED,
                                   "Call destroyed", nullptr);
    }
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
  const grpc_call_error err = grpc_call_start_batch(call_, ops, n, tag, nullptr);
  if (err != GRPC_CALL_OK) {
    svc.Take(tag);
    LogError("grpc_ohos: grpc_call_start_batch failed");
    return false;
  }
  return true;
}

// Reports a synchronous failure for an op that could not be started: invokes
// its callback (if any) right away and frees the op.
bool Call::FailInline(PendingOp* op, int code, const std::string& details) {
  OpResult r;
  r.status = Status{code, details};
  OpCallback cb = std::move(op->callback);
  if (op->type == PendingOp::HEADERS) {
    std::lock_guard<std::mutex> lock(mu_);
    headersResult_ = r;
    headersDone_ = true;
    cb = std::move(headersCallback_);
    headersCallback_ = nullptr;
  }
  DestroyBuffer(op->sendBuffer);
  DestroyBuffer(op->recvBuffer);
  delete op;
  if (cb) {
    cb(std::move(r));
  }
  return true;
}

// Completion thread. Reads core-owned output fields only after the batch
// event has been published (core fills them before publishing the event).
void Call::Complete(PendingOp* op, int success) {
  OpCallback cb = std::move(op->callback);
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
      cb = std::move(op->call->headersCallback_);
      op->call->headersCallback_ = nullptr;
      op->call->headersResult_ = r;
      op->call->headersDone_ = true;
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
      grpc_byte_buffer* buffer = op->recvBuffer;
      if (buffer->type == GRPC_BB_RAW &&
          buffer->data.raw.slice_buffer.count <= 1) {
        // Single slice: keep a reference instead of copying the bytes; the
        // JS thread copies them once when it builds the result.
        if (buffer->data.raw.slice_buffer.count == 1) {
          r.messageSlice =
              grpc_slice_ref(buffer->data.raw.slice_buffer.slices[0]);
        }
      } else {
        grpc_byte_buffer_reader reader;
        if (grpc_byte_buffer_reader_init(&reader, buffer)) {
          grpc_slice slice;
          while (grpc_byte_buffer_reader_next(&reader, &slice)) {
            const uint8_t* begin = GRPC_SLICE_START_PTR(slice);
            r.message.insert(r.message.end(), begin,
                             begin + GRPC_SLICE_LENGTH(slice));
            grpc_slice_unref(slice);
          }
          grpc_byte_buffer_reader_destroy(&reader);
        }
      }
      DestroyBuffer(buffer);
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
      op->call->finished_.store(true);
      break;
    }
    case PendingOp::WATCH:
      break;  // handled by CompletionService::Run
  }
  if (cb) {
    cb(std::move(r));
  }
}

bool Call::StartRecvHeaders(OpCallback cb) {
  std::unique_lock<std::mutex> lock(mu_);
  if (headersDone_) {
    OpResult r = headersResult_;
    lock.unlock();
    if (cb) {
      cb(std::move(r));
    }
    return true;
  }
  if (headersRequested_) {
    lock.unlock();
    if (cb) {
      OpResult r;
      r.status = Status{GRPC_STATUS_INTERNAL, "Headers already requested"};
      cb(std::move(r));
    }
    return true;
  }
  headersRequested_ = true;
  headersCallback_ = std::move(cb);
  return false;
}

bool Call::StartSend(const uint8_t* data, size_t len, bool closeAfter,
                     OpCallback cb) {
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

  grpc_op ops[2];
  memset(ops, 0, sizeof(ops));
  ops[0].op = GRPC_OP_SEND_MESSAGE;
  ops[0].data.send_message.send_message = op->sendBuffer;
  size_t count = 1;
  if (closeAfter) {
    // The last message and the half-close travel in one batch.
    ops[1].op = GRPC_OP_SEND_CLOSE_FROM_CLIENT;
    count = 2;
  }
  if (!StartBatch(ops, count, op)) {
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
    std::unique_lock<std::mutex> lock(mu_);
    if (finishStarted_) {
      lock.unlock();
      OpResult r;
      r.status = Status{GRPC_STATUS_INTERNAL, "Finish already requested"};
      if (cb) {
        cb(std::move(r));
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

bool Call::GetAuthContext(MetadataMap* out) {
  if (call_ == nullptr) {
    return false;
  }
  // The context is owned by the call; the reference returned here must be
  // released (grpc_auth_context_release only drops that reference).
  grpc_auth_context* ctx = grpc_call_auth_context(call_);
  if (ctx == nullptr) {
    return false;
  }
  grpc_auth_property_iterator it = grpc_auth_context_property_iterator(ctx);
  const grpc_auth_property* property = nullptr;
  while ((property = grpc_auth_property_iterator_next(&it)) != nullptr) {
    out->emplace_back(property->name,
                      std::string(property->value, property->value_length));
  }
  grpc_auth_context_release(ctx);
  return true;
}

}  // namespace grpc_ohos
