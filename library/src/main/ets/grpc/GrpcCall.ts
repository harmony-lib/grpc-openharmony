/**
 * GrpcCall – 表示单个 gRPC 调用（一元或流式）
 *
 * 底层调用句柄的封装，提供流式消息发送/接收和调用完成等功能。
 */

import nativeModule from 'liblibrary.so';
import { GrpcMetadata } from './GrpcMetadata';
import { GrpcStatus, GrpcStatusCode } from './GrpcStatus';

/**
 * 每次调用的配置选项
 *
 * @property timeoutMs      超时时间（毫秒）
 * @property metadata       附加的元数据
 * @property waitForReady   是否等待通道就绪
 */
export interface CallOptions {
  timeoutMs?: number;
  metadata?: GrpcMetadata;
  waitForReady?: boolean;
}

/**
 * 一元调用的结果
 *
 * @property data             响应数据
 * @property status           调用状态
 * @property trailingMetadata 尾部元数据
 */
export interface UnaryCallResult {
  data: Uint8Array;
  status: GrpcStatus;
  trailingMetadata: GrpcMetadata;
}

/**
 * 流式调用完成的结果
 *
 * @property code             状态码
 * @property details          状态详情
 * @property trailingMetadata 尾部元数据
 */
export interface StreamFinishResult {
  code: GrpcStatusCode;
  details: string;
  trailingMetadata: GrpcMetadata;
}

/**
 * GrpcCall – 底层流式调用句柄
 *
 * 通过原生句柄引用底层 C++ 调用对象，提供流式消息的发送、接收和关闭操作。
 */
export class GrpcCall {
  private streamHandle: number;

  constructor(streamHandle: number) {
    this.streamHandle = streamHandle;
  }

  /**
   * Send a message to the server (streaming)
   */
  sendMessage(data: Uint8Array): boolean {
    return nativeModule.callSendMessage(this.streamHandle, data);
  }

  /**
   * Receive a message from the server (streaming, async)
   * Returns null on EOF
   */
  async recvMessage(): Promise<Uint8Array | null> {
    return nativeModule.callRecvMessage(this.streamHandle) as Promise<Uint8Array | null>;
  }

  /**
   * Signal that the client is done sending (half-close)
   */
  sendClose(): boolean {
    return nativeModule.callSendClose(this.streamHandle);
  }

  /**
   * Finish the stream and receive trailing metadata + status
   */
  finish(): StreamFinishResult {
    const result = nativeModule.callFinish(this.streamHandle) as {
      code: number;
      details: string;
      trailingMetadata: Record<string, string>;
    };
    return {
      code: result.code as GrpcStatusCode,
      details: result.details,
      trailingMetadata: GrpcMetadata.fromObject(result.trailingMetadata),
    };
  }

  /**
   * Get the native stream handle
   */
  get nativeHandle(): number {
    return this.streamHandle;
  }
}
