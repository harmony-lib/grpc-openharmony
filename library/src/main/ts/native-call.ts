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

import {
  grpcCallCreate as callCreate,
  grpcCallRecvHeaders as callRecvHeaders,
  grpcCallSend as callSend,
  grpcCallHalfClose as callHalfClose,
  grpcCallRecv as callRecv,
  grpcCallFinish as callFinish,
  grpcCallGetAuthContext as callGetAuthContext,
  grpcCallCancel as callCancel,
  NativeAuthContext,
  NativeStatus,
} from 'libgrpc_napi.so';
import { Call, InterceptingListener, MessageContext, StatusObject } from './call-interface';
import { CallCredentials } from './call-credentials';
import { AuthContext } from './auth-context';
import { Status } from './constants';
import { Deadline, getRelativeTimeout } from './deadline';
import { Metadata } from './metadata';
import { getErrorMessage } from './error';
import { restrictControlPlaneStatusCode } from './control-plane-status';
import { computeServiceUrl } from './uri-parser';
import { getNextCallNumber } from './call-number';
import { Buffer, bufferToUint8Array, uint8ArrayToArrayBuffer } from './wrapper/buffer';

/**
 * GRPC_INITIAL_METADATA_* flags of the bundled gRPC C core (1.78.1). The
 * core only defines the wait-for-ready pair; idempotent / cacheable / corked
 * were removed upstream and are not forwarded.
 */
const INITIAL_METADATA_WAIT_FOR_READY = 0x20;
const INITIAL_METADATA_WAIT_FOR_READY_EXPLICITLY_SET = 0x80;

/**
 * Maps the C-core auth context properties to the upstream AuthContext shape.
 * The C core records the transport security as `transport_security_type`
 * (e.g. "ssl"); the peer certificate itself is not exposed on OpenHarmony.
 */
function toAuthContext(native: NativeAuthContext | null): AuthContext | null {
  if (native === null) {
    return null;
  }
  const result: AuthContext = {};
  for (let i = 0; i < native.keys.length; i++) {
    if (native.keys[i] === 'transport_security_type') {
      result.transportSecurityType = native.values[i];
    }
  }
  return result;
}

function toStatusObject(status: NativeStatus): StatusObject {
  return {
    code: status.code as Status,
    details: status.details,
    metadata: Metadata.fromNativeEntries(status.metadata),
  };
}

/**
 * Call implementation backed by the gRPC C core through the NAPI bridge.
 *
 * Mapping of the upstream (grpc-js) receive semantics onto the C core:
 *  - The final status (RECV_STATUS_ON_CLIENT) is requested as soon as the
 *    native call exists, independently of message reads. Deadlines, server
 *    cancellations and transport failures are therefore always observed,
 *    even when the application is not reading.
 *  - A non-OK status is delivered as soon as it arrives. An OK status is
 *    delivered only after the read side reached its end (a read returned
 *    no message), as upstream does.
 *  - Messages are pulled one at a time (RECV_MESSAGE). One message may be
 *    received ahead and held until the stream asks for it (startRead()), so
 *    a slow consumer applies backpressure to the wire after at most one
 *    buffered message.
 *
 * Send ordering: all sends and the half-close run through a single promise
 * queue, so write() followed by end() always keeps its order, and a
 * half-close requested while messages are still queued is merged into the
 * last message's batch.
 */
export class NativeCall implements Call {
  private handle: number | null = null;
  private listener: InterceptingListener | null = null;
  private credentials: CallCredentials | null = null;
  private readonly method: string;
  private readonly deadline: Deadline;
  private readonly host: string | null;
  private readonly callNumber: number;
  private authContext: AuthContext | null = null;

  // Lifecycle
  private ready: Promise<void> = Promise.resolve();
  private initPending = false;      // start() was called, no native call yet
  private cancelled = false;
  private cancelStatus: StatusObject | null = null;
  private finished = false;         // a status has been delivered to the listener
  private finalStatus: StatusObject | null = null;  // received, maybe held

  // Send side
  private sendQueue: Promise<void> = Promise.resolve();
  private pendingSends = 0;         // queued or in-flight messages
  private closeRequested = false;   // half-close waiting for the last queued message
  private halfClosed = false;       // the half-close batch was started

  // Receive side
  private headersDelivered = false;
  private readPending = false;      // a RECV_MESSAGE batch is in flight
  private readRequested = false;    // the stream asked for the next message
  private heldMessage: ArrayBuffer | null = null;  // received ahead of the request
  private eof = false;              // the server closed its side (seen by a read)

  constructor(
    private channelHandle: number,
    private peer: string,
    method: string,
    deadline: Deadline,
    host: string | null | undefined
  ) {
    this.callNumber = getNextCallNumber();
    this.method = method;
    this.deadline = deadline;
    this.host = host ?? null;
  }

  setCredentials(credentials: CallCredentials): void {
    this.credentials = credentials;
  }

  getPeer(): string {
    return this.peer;
  }

  getCallNumber(): number {
    return this.callNumber;
  }

  getAuthContext(): AuthContext | null {
    // While the call is in flight the properties are read through the native
    // handle; after the final status arrived the copy shipped with it is used.
    if (this.handle !== null) {
      this.authContext = toAuthContext(callGetAuthContext(this.handle));
    }
    return this.authContext;
  }

  start(metadata: Metadata, listener: InterceptingListener): void {
    this.listener = listener;
    if (this.initPending) {
      return;
    }
    if (this.finished) {
      // Cancelled before start(): report how the call ended to the listener
      // that is only being attached now.
      listener.onReceiveStatus(this.cancelStatus ?? this.finalStatus ?? {
        code: Status.CANCELLED,
        details: 'Cancelled on client',
        metadata: new Metadata(),
      });
      return;
    }
    this.initPending = true;
    // Deferred by a microtask so that a failure reported before the native
    // call exists never reaches the caller synchronously inside start().
    this.ready = Promise.resolve().then(() => this.init(metadata));
  }

  /** Resolves call credentials, then creates the native call. */
  private async init(metadata: Metadata): Promise<void> {
    let finalMetadata = metadata;
    if (this.credentials) {
      try {
        const generated = await this.credentials.generateMetadata({
          method_name: this.method,
          service_url: computeServiceUrl(this.host ?? this.peer, this.method),
        });
        finalMetadata = metadata.clone();
        finalMetadata.merge(generated);
      } catch (e) {
        // The error of a metadata plugin is a control-plane status: only
        // codes appropriate for the control plane are passed through.
        const error = e as Error & { code?: number };
        const { code, details } = restrictControlPlaneStatusCode(
          typeof error.code === 'number' ? error.code : Status.UNKNOWN,
          `Getting metadata from plugin failed with error: ${getErrorMessage(e)}`
        );
        this.failBeforeStart(code, details);
        return;
      }
    }
    if (this.cancelled) {
      this.failBeforeStart(this.cancelStatus!.code, this.cancelStatus!.details);
      return;
    }
    // The deadline is measured from now, as in upstream where the call's
    // timer starts when the call stream is created.
    const relative = getRelativeTimeout(this.deadline);
    if (relative === 0) {
      this.failBeforeStart(Status.DEADLINE_EXCEEDED, 'Deadline exceeded');
      return;
    }
    const entries = finalMetadata.toNativeEntries();
    // The waitForReady Metadata option maps to the wait-for-ready flags of
    // the C core (upstream queues the call until a pick succeeds instead).
    // It must be marked as explicitly set so that it overrides the channel /
    // service-config default.
    let initialFlags = 0;
    if (finalMetadata.getOptions().waitForReady) {
      initialFlags |= INITIAL_METADATA_WAIT_FOR_READY | INITIAL_METADATA_WAIT_FOR_READY_EXPLICITLY_SET;
    }
    let handle: number;
    try {
      handle = callCreate(
        this.channelHandle,
        this.method,
        relative === Infinity ? 0 : relative,
        entries.keys,
        entries.values,
        this.host ?? undefined,
        initialFlags
      );
    } catch (e) {
      this.failBeforeStart(
        Status.UNAVAILABLE,
        `Failed to create call: ${getErrorMessage(e)}`
      );
      return;
    }
    this.handle = handle;
    this.initPending = false;
    this.receiveHeaders(handle);
    this.issueRead();
    this.receiveStatus(handle);
  }

  /** Ends a call that failed before a native call exists. */
  private failBeforeStart(code: Status, details: string): void {
    this.initPending = false;
    this.deliverStatus({ code, details, metadata: new Metadata() });
  }

  // ── Receive side ──────────────────────────────────────────────────────────

  private receiveHeaders(handle: number): void {
    callRecvHeaders(handle).then(
      headers => {
        if (this.handle !== handle) {
          return;
        }
        this.headersDelivered = true;
        this.listener?.onReceiveMetadata(Metadata.fromNativeEntries(headers));
        this.flushHeldMessage();
      },
      () => {
        // Headers did not arrive (cancelled / deadline / connection error):
        // the final status reports the reason.
        this.headersDelivered = true;
        this.flushHeldMessage();
      }
    );
  }

  private receiveStatus(handle: number): void {
    callFinish(handle).then(
      status => {
        if (this.handle !== handle) {
          return;
        }
        this.finalStatus = toStatusObject(status);
        this.authContext = toAuthContext(status.authContext);
        this.maybeDeliverFinalStatus();
      },
      e => {
        if (this.handle !== handle) {
          return;
        }
        this.finalStatus = {
          code: Status.INTERNAL,
          details: `Failed to receive call status: ${getErrorMessage(e)}`,
          metadata: new Metadata(),
        };
        this.maybeDeliverFinalStatus();
      }
    );
  }

  private maybeDeliverFinalStatus(): void {
    const status = this.finalStatus;
    if (status === null || this.finished) {
      return;
    }
    // An OK status is only delivered once every message has been pulled
    // from the wire, mirroring upstream (the 'end' of the read side).
    if (status.code === Status.OK && !this.eof) {
      return;
    }
    this.deliverStatus(status);
  }

  private onEof(): void {
    this.eof = true;
    this.maybeDeliverFinalStatus();
  }

  private deliverStatus(status: StatusObject): void {
    if (this.finished) {
      return;
    }
    this.finished = true;
    this.handle = null;
    this.listener?.onReceiveStatus(status);
  }

  /**
   * Asks for the next message. Each call releases one message to the
   * listener; it is the read-side backpressure valve of the stream.
   */
  startRead(): void {
    if (this.finished || this.cancelled || this.eof) {
      return;
    }
    const held = this.heldMessage;
    if (held !== null) {
      this.heldMessage = null;
      this.deliverMessage(held);
      this.issueRead();
      return;
    }
    this.readRequested = true;
    this.issueRead();
  }

  /** Keeps one RECV_MESSAGE batch in flight while nothing is held back. */
  private issueRead(): void {
    const handle = this.handle;
    if (handle === null || this.readPending || this.eof || this.finished) {
      return;
    }
    this.readPending = true;
    callRecv(handle).then(
      message => {
        if (this.handle !== handle) {
          return;  // the call is over; the result is dropped
        }
        this.readPending = false;
        if (message === null) {
          this.onEof();
          return;
        }
        const data = uint8ArrayToArrayBuffer(message);
        if (this.readRequested && this.headersDelivered) {
          this.readRequested = false;
          this.deliverMessage(data);
          this.issueRead();
        } else {
          this.heldMessage = data;
        }
      },
      () => {
        if (this.handle !== handle) {
          return;
        }
        // The read batch failed (cancelled / deadline): the final status,
        // which arrives separately, reports the reason.
        this.readPending = false;
        this.onEof();
      }
    );
  }

  private flushHeldMessage(): void {
    const held = this.heldMessage;
    if (held !== null && this.readRequested && !this.finished) {
      this.heldMessage = null;
      this.readRequested = false;
      this.deliverMessage(held);
      this.issueRead();
    }
  }

  private deliverMessage(data: ArrayBuffer): void {
    this.listener?.onReceiveMessage(data);
  }

  // ── Send side ─────────────────────────────────────────────────────────────

  sendMessageWithContext(context: MessageContext, message: Buffer): void {
    if (this.finished || this.cancelled) {
      context.callback?.(new Error('Call is already finished'));
      return;
    }
    // A view over the serialized message; the native bridge copies the bytes
    // into the gRPC core when the batch starts.
    const bytes = bufferToUint8Array(message);
    this.pendingSends++;
    this.sendQueue = this.sendQueue
      .then(() => this.ready)
      .then(async () => {
        if (this.handle === null || this.finished || this.cancelled) {
          throw new Error('Call is already finished');
        }
        // A half-close requested while this was the last queued message
        // travels in the same batch (one batch instead of two).
        const closeAfter = this.closeRequested && this.pendingSends === 1;
        if (closeAfter) {
          this.closeRequested = false;
          this.halfClosed = true;
        }
        await callSend(this.handle, bytes, closeAfter);
      })
      .then(
        () => {
          this.onSendSettled(context, null);
        },
        (e: Error) => {
          // The send failure reaches the write callback only. The call is
          // not cancelled here: its final status reports the real reason.
          this.onSendSettled(
            context,
            new Error(`Message send failed: ${getErrorMessage(e)}`)
          );
        }
      );
  }

  private onSendSettled(context: MessageContext, error: Error | null): void {
    if (this.pendingSends > 0) {
      this.pendingSends--;
    }
    // A half-close that arrived while the last send was already in flight
    // (so it could not be merged) is issued once the queue is empty.
    if (this.closeRequested && this.pendingSends === 0) {
      this.startHalfClose();
    }
    context.callback?.(error);
  }

  halfClose(): void {
    if (this.finished || this.cancelled || this.halfClosed || this.closeRequested) {
      return;
    }
    if (this.pendingSends > 0) {
      // Merged into the last queued message once it starts, or issued right
      // after it if it already started.
      this.closeRequested = true;
      return;
    }
    this.startHalfClose();
  }

  private startHalfClose(): void {
    this.closeRequested = false;
    this.halfClosed = true;
    this.sendQueue = this.sendQueue
      .then(() => this.ready)
      .then(async () => {
        const handle = this.handle;
        if (handle === null || this.finished || this.cancelled) {
          return;
        }
        await callHalfClose(handle);
      })
      .catch(() => {
        // Reported through the final status.
      });
  }

  cancelWithStatus(status: Status, details: string): void {
    if (this.cancelled || this.finished) {
      return;
    }
    this.cancelled = true;
    const cancelStatus: StatusObject = {
      code: status,
      details,
      metadata: new Metadata(),
    };
    this.cancelStatus = cancelStatus;
    if (this.handle !== null) {
      // Cancels the native call (RST_STREAM to the server); the pending
      // batches complete with failures that are all ignored from here on.
      callCancel(this.handle, status, details);
      this.deliverStatus(cancelStatus);
    } else if (!this.initPending) {
      this.deliverStatus(cancelStatus);
    }
    // While init is pending, init() observes `cancelled` and delivers it.
  }
}
