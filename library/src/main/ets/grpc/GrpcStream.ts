/**
 * GrpcStream – 高层流式调用抽象
 *
 * 封装 GrpcCall 的流式操作，提供生命周期管理和事件回调机制。
 * 支持双向流式通信：客户端和服务端可以交替发送消息。
 */

import { GrpcCall, CallOptions, StreamFinishResult } from './GrpcCall';
import { GrpcMetadata } from './GrpcMetadata';
import { GrpcStatus, GrpcStatusCode } from './GrpcStatus';

/**
 * Stream event types
 */
export enum StreamEventType {
  INITIAL_METADATA = 'initial_metadata',
  MESSAGE = 'message',
  HALF_CLOSE = 'half_close',
  COMPLETE = 'complete',
  ERROR = 'error',
}

/**
 * Stream event
 */
export interface StreamEvent {
  type: StreamEventType;
  data?: Uint8Array;
  metadata?: GrpcMetadata;
  statusCode?: GrpcStatusCode;
  statusDetail?: string;
}

/**
 * Stream event callback
 */
export type StreamCallback = (event: StreamEvent) => void;

/**
 * GrpcStream – high-level bidirectional streaming
 *
 * Usage:
 *   const stream = client.createStream('/pkg.Svc/Chat');
 *   stream.onEvent((event) => { ... });
 *   await stream.start();
 *   stream.sendMessage(data);
 *   stream.writesDone();
 *   const result = await stream.finish();
 */
export class GrpcStream {
  private call: GrpcCall;
  private callback: StreamCallback | null = null;
  private _finished: boolean = false;

  constructor(call: GrpcCall) {
    this.call = call;
  }

  /**
   * Register an event callback
   */
  onEvent(callback: StreamCallback): GrpcStream {
    this.callback = callback;
    return this;
  }

  /**
   * Start the stream (sends initial metadata)
   */
  async start(initialMetadata?: GrpcMetadata): Promise<GrpcStatus> {
    // Initial metadata is sent implicitly by the native layer
    if (this.callback) {
      this.callback({
        type: StreamEventType.INITIAL_METADATA,
        metadata: initialMetadata || new GrpcMetadata(),
      });
    }
    return GrpcStatus.Ok();
  }

  /**
   * Send a message to the server
   */
  sendMessage(data: Uint8Array): boolean {
    return this.call.sendMessage(data);
  }

  /**
   * Signal that the client is done sending
   */
  writesDone(): boolean {
    const result = this.call.sendClose();
    if (this.callback) {
      this.callback({ type: StreamEventType.HALF_CLOSE });
    }
    return result;
  }

  /**
   * Read one message from the server (async)
   * Returns null on EOF
   */
  async readMessage(): Promise<Uint8Array | null> {
    const data = await this.call.recvMessage();
    if (data !== null && this.callback) {
      this.callback({ type: StreamEventType.MESSAGE, data });
    }
    return data;
  }

  /**
   * Finish the stream and receive trailing metadata + status
   */
  async finish(): Promise<StreamFinishResult> {
    const result = this.call.finish();
    this._finished = true;

    if (this.callback) {
      this.callback({
        type: StreamEventType.COMPLETE,
        metadata: result.trailingMetadata,
        statusCode: result.code,
        statusDetail: result.details,
      });
    }

    return result;
  }

  /**
   * Check if the stream is finished
   */
  get finished(): boolean {
    return this._finished;
  }
}
