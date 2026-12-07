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

import { EventEmitter } from './event-emitter';
import { StatusObject, MessageContext } from './call-interface';
import { Status } from './constants';
import { EmitterAugmentation1 } from './events';
import { Metadata } from './metadata';
import { ObjectReadable, ObjectWritable, WriteCallback } from './object-stream';
import { InterceptingCallInterface } from './client-interceptors';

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
  /**
   * 1.x compatibility: on writable/duplex streams close() is an alias of
   * end() (half-close); on readable streams it is an alias of cancel().
   */
  close(): void;
  getPeer(): string;
} & EmitterAugmentation1<'metadata', Metadata> &
  EmitterAugmentation1<'response', Metadata> &
  EmitterAugmentation1<'status', StatusObject> &
  EmitterAugmentation1<'error', ServiceError>;

/**
 * A type representing the return value of a unary method call.
 */
export type ClientUnaryCall = SurfaceCall;

/**
 * A type representing the return value of a server stream method call.
 */
export type ClientReadableStream<ResponseType> = SurfaceCall &
  ObjectReadable<ResponseType>;

/**
 * A type representing the return value of a client stream method call.
 */
export type ClientWritableStream<RequestType> = SurfaceCall &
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

export class ClientUnaryCallImpl
  extends EventEmitter
  implements ClientUnaryCall
{
  public call?: InterceptingCallInterface;

  cancel(): void {
    this.call?.cancelWithStatus(Status.CANCELLED, 'Cancelled on client');
  }

  /** 1.x compatibility: close() on a unary call is an alias of cancel(). */
  close(): void {
    this.cancel();
  }

  getPeer(): string {
    return this.call?.getPeer() ?? 'unknown';
  }
}

/**
 * Shared object-mode readable state: buffers messages until the user attaches
 * a 'data' listener (flowing mode) or calls read() (paused mode), then emits
 * 'end'/'close' once the stream is fully consumed.
 */
class ReadableState<T> {
  private buffered: T[] = [];
  private ended = false;
  private endEmitted = false;
  private closeEmitted = false;
  hadError = false;

  constructor(private emitter: EventEmitter) {}

  push(message: T | null): void {
    if (this.ended) {
      return;
    }
    if (message === null) {
      this.ended = true;
      this.maybeEmitEnd();
      return;
    }
    if (this.emitter.listenerCount('data') > 0) {
      this.emitter.emit('data', message);
    } else {
      this.buffered.push(message);
    }
  }

  read(): T | null {
    const message = this.buffered.shift();
    this.maybeEmitEnd();
    return message ?? null;
  }

  /** Called when a 'data' listener is attached: switch to flowing mode. */
  enterFlowingMode(): void {
    const buffered = this.buffered;
    this.buffered = [];
    for (const message of buffered) {
      this.emitter.emit('data', message);
    }
    this.maybeEmitEnd();
  }

  private maybeEmitEnd(): void {
    if (!this.ended || this.buffered.length > 0) {
      return;
    }
    if (!this.hadError && !this.endEmitted) {
      this.endEmitted = true;
      this.emitter.emit('end');
    }
    this.emitClose();
  }

  emitClose(): void {
    if (!this.closeEmitted) {
      this.closeEmitted = true;
      this.emitter.emit('close');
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

  cancel(): void {
    this.call?.cancelWithStatus(Status.CANCELLED, 'Cancelled on client');
  }

  getPeer(): string {
    return this.call?.getPeer() ?? 'unknown';
  }

  /** @internal Used by Client to deliver responses. */
  push(message: ResponseType | null): void {
    this.readableState.push(message);
  }

  read(_size?: number): ResponseType | null {
    return this.readableState.read();
  }

  /**
   * Legacy compatibility: 1.x exposed close() on readable streams to tear
   * down the HTTP/2 stream. In 2.x it is an alias of cancel().
   */
  close(): void {
    this.cancel();
  }

  destroy(_error?: Error): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.cancel();
    this.readableState.emitClose();
    this.removeAllListeners();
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
  private halfClosed = false;
  private destroyed = false;

  cancel(): void {
    this.call?.cancelWithStatus(Status.CANCELLED, 'Cancelled on client');
  }

  getPeer(): string {
    return this.call?.getPeer() ?? 'unknown';
  }

  write(
    chunk: RequestType,
    encodingOrCallback?: string | number | WriteCallback,
    callback?: WriteCallback
  ): boolean {
    const { flags, callback: cb } = parseWriteArgs(
      encodingOrCallback,
      callback
    );
    const context: MessageContext = { callback: cb, flags };
    this.call?.sendMessageWithContext(context, chunk);
    return true;
  }

  end(
    chunkOrCallback?: RequestType | WriteCallback,
    encodingOrCallback?: string | number | WriteCallback,
    callback?: WriteCallback
  ): void {
    let chunk: RequestType | undefined;
    let cb: WriteCallback | undefined;
    if (typeof chunkOrCallback === 'function') {
      cb = chunkOrCallback as WriteCallback;
    } else {
      chunk = chunkOrCallback;
      cb = parseWriteArgs(encodingOrCallback, callback).callback;
    }
    if (this.halfClosed) {
      cb?.();
      return;
    }
    this.halfClosed = true;
    if (chunk !== undefined && chunk !== null) {
      this.write(chunk, cb);
    } else {
      cb?.();
    }
    // The native send queue guarantees this half-close runs after all
    // pending writes: no setTimeout(0) workaround is needed anymore.
    this.call?.halfClose();
    this.emit('finish');
  }

  /**
   * Legacy compatibility: close() is an alias of end(). Both share the same
   * ordered write queue, so write(); close() always sends in order.
   */
  close(): void {
    this.end();
  }

  destroy(_error?: Error): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.cancel();
    this.emit('close');
    this.removeAllListeners();
  }
}

export class ClientDuplexStreamImpl<RequestType, ResponseType>
  extends ClientWritableStreamImpl<RequestType>
  implements ClientDuplexStream<RequestType, ResponseType>
{
  private readableState = new ReadableState<ResponseType>(this);
  private readableDestroyed = false;

  /** @internal Used by Client to deliver responses. */
  push(message: ResponseType | null): void {
    this.readableState.push(message);
  }

  read(_size?: number): ResponseType | null {
    return this.readableState.read();
  }

  destroy(error?: Error): void {
    if (this.readableDestroyed) {
      return;
    }
    this.readableDestroyed = true;
    super.destroy(error);
    this.readableState.emitClose();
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