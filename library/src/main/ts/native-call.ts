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
  grpcCallCancel as callCancel,
} from 'libgrpc_napi.so';
import buffer from '@ohos.buffer';
import { Call, InterceptingListener, MessageContext, StatusObject } from './call-interface';
import { CallCredentials } from './call-credentials';
import { Status } from './constants';
import { Deadline, getRelativeTimeout } from './deadline';
import { Metadata } from './metadata';
import { getErrorMessage } from './error';
import { Buffer } from './wrapper/buffer';

/**
 * Serialize helper output → JS Uint8Array accepted by grpcCallSend.
 *
 * An @ohos.buffer.Buffer is not a JS typed array, so it cannot be passed to
 * the native bridge and its indexed access is not reliable either. When the
 * Buffer is a view of a whole ArrayBuffer (what `buffer.from(arrayBuffer)`
 * produces, as the turbo-trans-protobuf clients do), the bytes are taken
 * from that ArrayBuffer; otherwise they are read through readUInt8().
 */
function toUint8Array(message: Buffer): Uint8Array {
  if (message instanceof Uint8Array) {
    return message;
  }
  const length = message.length;
  const backing: ArrayBuffer | undefined = message.buffer;
  if (backing instanceof ArrayBuffer && backing.byteLength === length) {
    // slice() copies so a caller reusing the buffer cannot race the send
    return new Uint8Array(backing.slice(0));
  }
  const copy = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    copy[i] = message.readUInt8(i);
  }
  return copy;
}

/**
 * Call implementation backed by the gRPC C core through the NAPI bridge.
 *
 * Ordering guarantees:
 *  - All sends and the half-close run through a single promise queue, so
 *    write() followed by end() always keeps its order.
 *  - The response pipeline (headers → messages → status) runs independently
 *    of the send queue, as required for bidirectional streaming.
 *  - No native operation blocks a thread of the JS runtime: batches are
 *    started on the JS thread and their completions are delivered by the
 *    gRPC completion thread through a thread-safe function (see grpc_core.cpp).
 */
export class NativeCall implements Call {
  private handle: number | null = null;
  private listener: InterceptingListener | null = null;
  private credentials: CallCredentials | null = null;
  private readonly method: string;
  private readonly timeoutMs: number;
  private readonly deadlineExpired: boolean;
  private readonly host: string | null;
  private readonly waitForReady: boolean;
  private sendQueue: Promise<void> = Promise.resolve();
  private ready: Promise<void> = Promise.resolve();
  private initPending = true;
  private failed = false;
  private finished = false;
  private cancelled = false;
  private statusDelivered = false;
  private cancelStatus: StatusObject | null = null;

  constructor(
    private channelHandle: number,
    private peer: string,
    method: string,
    deadline: Deadline,
    host: string | null | undefined,
    waitForReady: boolean
  ) {
    this.method = method;
    this.host = host ?? null;
    this.waitForReady = waitForReady;
    const relative = getRelativeTimeout(deadline);
    this.deadlineExpired = relative === 0;
    this.timeoutMs = relative === Infinity ? 0 : relative;
  }

  setCredentials(credentials: CallCredentials): void {
    this.credentials = credentials;
  }

  getPeer(): string {
    return this.peer;
  }

  start(metadata: Metadata, listener: InterceptingListener): void {
    this.listener = listener;
    if (this.deadlineExpired) {
      this.initPending = false;
      this.failed = true;
      this.deliverStatus({
        code: Status.DEADLINE_EXCEEDED,
        details: 'Deadline exceeded',
        metadata: new Metadata(),
      });
      return;
    }
    this.ready = this.init(metadata);
    this.runResponsePipeline();
  }

  /** Creates the native call (after resolving call credentials). */
  private async init(metadata: Metadata): Promise<void> {
    let finalMetadata = metadata;
    if (this.credentials) {
      try {
        const generated = await this.credentials.generateMetadata({
          method_name: this.method,
          service_url: this.peer,
        });
        finalMetadata = metadata.clone();
        finalMetadata.merge(generated);
      } catch (e) {
        this.initPending = false;
        this.failed = true;
        this.deliverStatus({
          code: Status.UNAUTHENTICATED,
          details: `Getting metadata from plugin failed with error: ${getErrorMessage(e)}`,
          metadata: new Metadata(),
        });
        return;
      }
    }
    if (this.cancelled) {
      this.initPending = false;
      this.failed = true;
      this.deliverStatus(this.cancelStatus!);
      return;
    }
    try {
      this.handle = callCreate(
        this.channelHandle,
        this.method,
        this.timeoutMs,
        finalMetadata.toHttp2Headers() as Record<string, string | string[]>,
        this.waitForReady,
        this.host ?? undefined
      );
    } catch (e) {
      this.failed = true;
      this.deliverStatus({
        code: Status.UNAVAILABLE,
        details: `Failed to create call: ${getErrorMessage(e)}`,
        metadata: new Metadata(),
      });
    }
    this.initPending = false;
  }

  /** headers → message loop → final status. */
  private async runResponsePipeline(): Promise<void> {
    await this.ready;
    if (this.handle === null || this.statusDelivered) {
      return;
    }
    const handle = this.handle;
    try {
      const headers = await callRecvHeaders(handle);
      this.listener?.onReceiveMetadata(Metadata.fromHttp2Headers(headers));
    } catch (e) {
      // Headers failed (deadline / cancel / connection error). The final
      // status below reports the real reason.
    }
    // Message loop. Reads flow continuously; the surface streams buffer or
    // emit 'data' as appropriate.
    while (!this.finished && this.handle !== null) {
      let message: ArrayBuffer | null;
      try {
        message = await callRecv(this.handle);
      } catch (e) {
        break;
      }
      if (message === null) {
        break;
      }
      this.listener?.onReceiveMessage(buffer.from(message));
    }
    // Let pending writes / half-close settle so the native call is not
    // released while a send batch is still in flight.
    try {
      await this.sendQueue;
    } catch (e) {
      /* already reported through write callbacks */
    }
    await this.finish();
  }

  private async finish(): Promise<void> {
    if (this.finished || this.statusDelivered) {
      return;
    }
    this.finished = true;
    if (this.handle === null) {
      this.deliverStatus(
        this.cancelStatus ?? {
          code: Status.UNAVAILABLE,
          details: 'Call failed before it was started',
          metadata: new Metadata(),
        }
      );
      return;
    }
    const handle = this.handle;
    this.handle = null;
    try {
      const status = await callFinish(handle);
      this.deliverStatus({
        code: status.code as Status,
        details: status.details,
        metadata: Metadata.fromHttp2Headers(status.metadata),
      });
    } catch (e) {
      this.deliverStatus({
        code: Status.INTERNAL,
        details: `Failed to receive call status: ${getErrorMessage(e)}`,
        metadata: new Metadata(),
      });
    }
  }

  private deliverStatus(status: StatusObject): void {
    if (this.statusDelivered) {
      return;
    }
    this.statusDelivered = true;
    this.listener?.onReceiveStatus(status);
  }

  sendMessageWithContext(context: MessageContext, message: Buffer): void {
    if (this.finished || this.cancelled || this.failed) {
      context.callback?.(new Error('Call is already finished'));
      return;
    }
    // Copy the bytes into a JS Uint8Array: the native bridge only accepts
    // typed arrays (an @ohos.buffer.Buffer is a native object, not one), and
    // the caller may reuse the original buffer right after write() returns.
    const bytes = toUint8Array(message);
    this.sendQueue = this.sendQueue
      .then(() => this.ready)
      .then(async () => {
        if (this.handle === null || this.finished || this.cancelled) {
          throw new Error('Call is already finished');
        }
        await callSend(this.handle, bytes);
      })
      .then(
        () => {
          context.callback?.(null);
        },
        (e: Error) => {
          const error = new Error(`Message send failed: ${getErrorMessage(e)}`);
          context.callback?.(error);
          if (!this.finished && !this.cancelled) {
            this.cancelWithStatus(Status.INTERNAL, error.message);
          }
        }
      );
  }

  halfClose(): void {
    if (this.finished || this.cancelled || this.failed) {
      return;
    }
    this.sendQueue = this.sendQueue
      .then(() => this.ready)
      .then(async () => {
        if (this.handle === null || this.finished || this.cancelled) {
          return;
        }
        await callHalfClose(this.handle);
      })
      .catch((e: Error) => {
        if (!this.finished && !this.cancelled) {
          this.cancelWithStatus(
            Status.INTERNAL,
            `Half-close failed: ${getErrorMessage(e)}`
          );
        }
      });
  }

  startRead(): void {
    // Reads are driven continuously by runResponsePipeline(); surface
    // streams buffer messages until the user attaches 'data' listeners or
    // calls read(). Nothing to do here.
  }

  cancelWithStatus(status: Status, details: string): void {
    if (this.finished || this.cancelled) {
      return;
    }
    this.cancelled = true;
    this.cancelStatus = { code: status, details, metadata: new Metadata() };
    if (this.handle !== null) {
      // Real cancellation: propagates RST_STREAM to the server and fails
      // all pending native operations.
      callCancel(this.handle, status, details);
    } else if (!this.initPending) {
      this.deliverStatus(this.cancelStatus);
    }
    // If init is still pending it will observe this.cancelled and deliver
    // the status itself.
  }
}