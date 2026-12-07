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

import { EventEmitter, EventEmitterMethods } from './event-emitter';
import { StatusObject, MessageContext } from './call-interface';
import { AuthContext } from './auth-context';
import { Status } from './constants';
import { EmitterAugmentation1 } from './events';
import { Metadata } from './metadata';
import { ObjectReadable, ObjectWritable, WriteCallback } from './object-stream';
import { InterceptingCallInterface } from './client-interceptors';
import { Buffer } from './wrapper/buffer';

/**
 * A type extending the built-in Error object with additional fields.
 */
export type ServiceError = StatusObject & Error;

/**
 * A base type for all user-facing values returned by client-side method calls.
 */
export type SurfaceCall = {
  call?: InterceptingCallInterface;
  cancel(): void;
  getPeer(): string;
  getAuthContext(): AuthContext | null;
} & EventEmitterMethods &
  EmitterAugmentation1<'metadata', Metadata> &
  EmitterAugmentation1<'status', StatusObject>;

/**
 * A type representing the return value of a unary method call.
 */
export type ClientUnaryCall = SurfaceCall;

/**
 * A type representing the return value of a server stream method call.
 */
export type ClientReadableStream<ResponseType> = {
  deserialize: (chunk: Buffer) => ResponseType;
} & SurfaceCall &
  ObjectReadable<ResponseType>;

/**
 * A type representing the return value of a client stream method call.
 */
export type ClientWritableStream<RequestType> = {
  serialize: (value: RequestType) => Buffer;
} & SurfaceCall &
  ObjectWritable<RequestType>;

/**
 * A type representing the return value of a bidirectional stream method call.
 */
export type ClientDuplexStream<RequestType, ResponseType> =
  ClientWritableStream<RequestType> & ClientReadableStream<ResponseType>;

/**
 * Construct a ServiceError from a StatusObject. This function exists primarily
 * as an attempt to make the error stack trace clearly communicate that the
 * error is not necessarily a problem in gRPC itself.
 * @param status
 */
export function callErrorFromStatus(
  status: StatusObject,
  callerStack: string
): ServiceError {
  const message = `${status.code} ${Status[status.code]}: ${status.details}`;
  const error = new Error(message);
  const stack = `${error.stack}\nfor call at\n${callerStack}`;
  return Object.assign(new Error(message), status, { stack });
}

/** Number of messages a stream buffers before it stops pulling from the wire. */
const READABLE_HIGH_WATER_MARK = 16;
/** Number of unacknowledged writes above which write() reports backpressure. */
const WRITABLE_HIGH_WATER_MARK = 16;

export class ClientUnaryCallImpl
  extends EventEmitter
  implements ClientUnaryCall
{
  public call?: InterceptingCallInterface;

  cancel(): void {
    this.call?.cancelWithStatus(Status.CANCELLED, 'Cancelled on client');
  }

  getPeer(): string {
    return this.call?.getPeer() ?? 'unknown';
  }

  getAuthContext(): AuthContext | null {
    return this.call?.getAuthContext() ?? null;
  }
}

/**
 * Shared object-mode readable state, following Node.js Readable semantics:
 * messages are buffered up to a high water mark, then the stream stops
 * pulling messages from the call until they are consumed. Attaching a
 * 'data' listener switches to flowing mode, read() drains in paused mode;
 * 'end' / 'close' are emitted once the stream is fully consumed.
 */
class ReadableState<T> {
  private buffered: T[] = [];
  private flowing = false;
  private consumeRequested = false;  // a 'data' listener or read(): 'end' may be emitted
  private ended = false;
  private endEmitted = false;
  private closeEmitted = false;
  hadError = false;

  constructor(private owner: { call?: InterceptingCallInterface; emit(event: string, arg?: T): boolean }) {}

  /** Delivers a response from the call (null = the server is done). */
  push(message: T | null): void {
    if (this.ended) {
      return;
    }
    if (message === null) {
      this.ended = true;
      this.maybeEmitEnd();
      return;
    }
    if (this.flowing) {
      this.owner.emit('data', message);
    } else {
      this.buffered.push(message);
    }
    // Keep pulling while the consumer keeps up; stop at the high water mark.
    if (this.flowing || this.buffered.length < READABLE_HIGH_WATER_MARK) {
      this.owner.call?.startRead();
    }
  }

  read(): T | null {
    const message = this.buffered.shift() ?? null;
    this.consumeRequested = true;
    if (this.buffered.length < READABLE_HIGH_WATER_MARK) {
      this.owner.call?.startRead();
    }
    this.maybeEmitEnd();
    return message;
  }

  /** Called when a 'data' listener is attached: switch to flowing mode. */
  enterFlowingMode(): void {
    this.consumeRequested = true;
    if (this.flowing) {
      return;
    }
    this.flowing = true;
    const buffered = this.buffered;
    this.buffered = [];
    for (const message of buffered) {
      this.owner.emit('data', message);
    }
    if (!this.ended) {
      this.owner.call?.startRead();
    }
    this.maybeEmitEnd();
  }

  /** Stops emitting 'data'; messages are buffered up to the high water mark. */
  pause(): void {
    this.flowing = false;
  }

  /** Resumes emitting 'data', flushing the buffered messages first. */
  resume(): void {
    this.enterFlowingMode();
  }

  isPaused(): boolean {
    return !this.flowing;
  }

  private maybeEmitEnd(): void {
    // Like Node.js, 'end' is only emitted once the stream is being consumed
    // (a 'data' listener was attached or read() was called).
    if (!this.ended || this.buffered.length > 0 || !this.consumeRequested) {
      return;
    }
    if (!this.hadError && !this.endEmitted) {
      this.endEmitted = true;
      this.owner.emit('end');
    }
    this.emitClose();
  }

  emitClose(): void {
    if (!this.closeEmitted) {
      this.closeEmitted = true;
      this.owner.emit('close');
    }
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyListener = (...args: any[]) => void;

export class ClientReadableStreamImpl<ResponseType>
  extends EventEmitter
  implements ClientReadableStream<ResponseType>
{
  public call?: InterceptingCallInterface;
  private readableState = new ReadableState<ResponseType>(this);
  private destroyed = false;

  constructor(readonly deserialize: (chunk: Buffer) => ResponseType) {
    super();
  }

  cancel(): void {
    this.call?.cancelWithStatus(Status.CANCELLED, 'Cancelled on client');
  }

  getPeer(): string {
    return this.call?.getPeer() ?? 'unknown';
  }

  getAuthContext(): AuthContext | null {
    return this.call?.getAuthContext() ?? null;
  }

  /** @internal Used by Client to deliver responses. */
  push(message: ResponseType | null): void {
    this.readableState.push(message);
  }

  read(_size?: number): ResponseType {
    return this.readableState.read() as ResponseType;
  }

  pause(): this {
    this.readableState.pause();
    return this;
  }

  resume(): this {
    this.readableState.resume();
    return this;
  }

  isPaused(): boolean {
    return this.readableState.isPaused();
  }

  destroy(_error?: Error): this {
    if (this.destroyed) {
      return this;
    }
    this.destroyed = true;
    this.cancel();
    this.readableState.emitClose();
    this.removeAllListeners();
    return this;
  }

  emit(event: string | symbol, ...args: any[]): boolean {
    if (event === 'error') {
      this.readableState.hadError = true;
    }
    return super.emit(event, ...args);
  }

  on(event: string | symbol, listener: AnyListener): this {
    super.on(event, listener);
    if (event === 'data') {
      this.readableState.enterFlowingMode();
    }
    return this;
  }

  addListener(event: string | symbol, listener: AnyListener): this {
    return this.on(event, listener);
  }

  once(event: string | symbol, listener: AnyListener): this {
    super.once(event, listener);
    if (event === 'data') {
      this.readableState.enterFlowingMode();
    }
    return this;
  }

  prependListener(event: string | symbol, listener: AnyListener): this {
    super.prependListener(event, listener);
    if (event === 'data') {
      this.readableState.enterFlowingMode();
    }
    return this;
  }

  prependOnceListener(event: string | symbol, listener: AnyListener): this {
    super.prependOnceListener(event, listener);
    if (event === 'data') {
      this.readableState.enterFlowingMode();
    }
    return this;
  }
}

/**
 * Parses the tolerated write() argument forms:
 *   write(chunk), write(chunk, cb), write(chunk, flags, cb),
 *   write(chunk, encoding-as-flags-string, cb)  (1.x legacy signature)
 */
function parseWriteArgs(
  encodingOrCallback?: string | number | WriteCallback,
  callback?: WriteCallback
): { flags?: number; callback?: WriteCallback } {
  if (typeof encodingOrCallback === 'function') {
    return { callback: encodingOrCallback };
  }
  let flags: number | undefined;
  if (typeof encodingOrCallback === 'number') {
    flags = encodingOrCallback;
  } else if (typeof encodingOrCallback === 'string') {
    const parsed = Number(encodingOrCallback);
    if (!Number.isNaN(parsed)) {
      flags = parsed;
    }
  }
  return { flags, callback };
}

export class ClientWritableStreamImpl<RequestType>
  extends EventEmitter
  implements ClientWritableStream<RequestType>
{
  public call?: InterceptingCallInterface;
  private pendingWrites = 0;
  private needDrain = false;
  private halfClosed = false;
  private finishPending = false;
  private finishEmitted = false;
  private destroyed = false;

  constructor(readonly serialize: (value: RequestType) => Buffer) {
    super();
  }

  cancel(): void {
    this.call?.cancelWithStatus(Status.CANCELLED, 'Cancelled on client');
  }

  getPeer(): string {
    return this.call?.getPeer() ?? 'unknown';
  }

  getAuthContext(): AuthContext | null {
    return this.call?.getAuthContext() ?? null;
  }

  /**
   * Writes a message. Returns false once WRITABLE_HIGH_WATER_MARK messages
   * are waiting to be flushed; 'drain' is emitted when the queue empties
   * (Node.js Writable semantics).
   */
  write(
    chunk: RequestType,
    encodingOrCallback?: string | number | WriteCallback,
    callback?: WriteCallback
  ): boolean {
    const { flags, callback: cb } = parseWriteArgs(
      encodingOrCallback,
      callback
    );
    if (!this.call) {
      cb?.(new Error('Call is not initialized'));
      return true;
    }
    const stream = this;
    const context: MessageContext = {
      callback: (error?: Error | null) => {
        stream.onWriteComplete();
        cb?.(error);
      },
      flags,
    };
    this.pendingWrites++;
    this.call.sendMessageWithContext(context, chunk);
    if (this.pendingWrites >= WRITABLE_HIGH_WATER_MARK) {
      this.needDrain = true;
      return false;
    }
    return true;
  }

  private onWriteComplete(): void {
    if (this.pendingWrites > 0) {
      this.pendingWrites--;
    }
    if (this.pendingWrites === 0 && this.needDrain) {
      this.needDrain = false;
      this.emit('drain');
    }
    this.maybeFinish();
  }

  /** 'finish' once end() was called and every write has been flushed. */
  private maybeFinish(): void {
    if (this.finishPending && !this.finishEmitted && this.pendingWrites === 0) {
      this.finishEmitted = true;
      this.emit('finish');
    }
  }

  end(
    chunkOrCallback?: RequestType | WriteCallback,
    encodingOrCallback?: string | number | WriteCallback,
    callback?: WriteCallback
  ): this {
    let chunk: RequestType | undefined;
    let cb: WriteCallback | undefined;
    if (typeof chunkOrCallback === 'function') {
      cb = chunkOrCallback as WriteCallback;
    } else {
      chunk = chunkOrCallback;
      cb = parseWriteArgs(encodingOrCallback, callback).callback;
    }
    if (this.halfClosed) {
      cb?.(null);
      return this;
    }
    this.halfClosed = true;
    this.finishPending = true;
    if (chunk !== undefined && chunk !== null) {
      this.write(chunk, cb);
    } else {
      cb?.(null);
    }
    // The native send queue guarantees this half-close runs after all
    // pending writes (it is merged into the last one).
    this.call?.halfClose();
    if (this.pendingWrites === 0) {
      // Nothing to flush: 'finish' is still emitted asynchronously, as the
      // Node.js stream does.
      setTimeout(() => this.maybeFinish(), 0);
    }
    return this;
  }

  destroy(_error?: Error): this {
    if (this.destroyed) {
      return this;
    }
    this.destroyed = true;
    this.cancel();
    this.emit('close');
    this.removeAllListeners();
    return this;
  }
}

export class ClientDuplexStreamImpl<RequestType, ResponseType>
  extends ClientWritableStreamImpl<RequestType>
  implements ClientDuplexStream<RequestType, ResponseType>
{
  private readableState = new ReadableState<ResponseType>(this);
  private readableDestroyed = false;

  constructor(
    readonly serialize: (value: RequestType) => Buffer,
    readonly deserialize: (chunk: Buffer) => ResponseType
  ) {
    super(serialize);
  }

  /** @internal Used by Client to deliver responses. */
  push(message: ResponseType | null): void {
    this.readableState.push(message);
  }

  read(_size?: number): ResponseType {
    return this.readableState.read() as ResponseType;
  }

  pause(): this {
    this.readableState.pause();
    return this;
  }

  resume(): this {
    this.readableState.resume();
    return this;
  }

  isPaused(): boolean {
    return this.readableState.isPaused();
  }

  destroy(error?: Error): this {
    if (this.readableDestroyed) {
      return this;
    }
    this.readableDestroyed = true;
    super.destroy(error);
    this.readableState.emitClose();
    return this;
  }

  emit(event: string | symbol, ...args: any[]): boolean {
    if (event === 'error') {
      this.readableState.hadError = true;
    }
    return super.emit(event, ...args);
  }

  on(event: string | symbol, listener: AnyListener): this {
    super.on(event, listener);
    if (event === 'data') {
      this.readableState.enterFlowingMode();
    }
    return this;
  }

  addListener(event: string | symbol, listener: AnyListener): this {
    return this.on(event, listener);
  }

  once(event: string | symbol, listener: AnyListener): this {
    super.once(event, listener);
    if (event === 'data') {
      this.readableState.enterFlowingMode();
    }
    return this;
  }

  prependListener(event: string | symbol, listener: AnyListener): this {
    super.prependListener(event, listener);
    if (event === 'data') {
      this.readableState.enterFlowingMode();
    }
    return this;
  }

  prependOnceListener(event: string | symbol, listener: AnyListener): this {
    super.prependOnceListener(event, listener);
    if (event === 'data') {
      this.readableState.enterFlowingMode();
    }
    return this;
  }
}
