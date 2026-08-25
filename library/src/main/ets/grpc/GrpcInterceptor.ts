/**
 * GrpcInterceptor – 拦截和修改 gRPC 调用
 *
 * 拦截器可以在请求发送前和响应接收后执行自定义逻辑，
 * 例如添加认证头、记录日志、修改请求/响应数据等。
 */

import { GrpcMetadata } from './GrpcMetadata';
import { GrpcStatus } from './GrpcStatus';

/**
 * InterceptorContext – data passed through the interceptor chain
 */
export interface InterceptorContext {
  method: string;
  requestMetadata: GrpcMetadata;
  requestBytes: Uint8Array;
  responseMetadata: GrpcMetadata;
  trailingMetadata: GrpcMetadata;
  responseBytes: Uint8Array;
  status: GrpcStatus;
}

/**
 * Interceptor – abstract interface for call interception
 */
export interface GrpcInterceptor {
  /**
   * Called before the request is sent to the server.
   * Return false to abort the call.
   */
  beforeSend(ctx: InterceptorContext): boolean;

  /**
   * Called after the response is received from the server.
   */
  afterReceive(ctx: InterceptorContext): void;
}

/**
 * LoggingInterceptor – logs all calls to console
 */
export class LoggingInterceptor implements GrpcInterceptor {
  beforeSend(ctx: InterceptorContext): boolean {
    console.info(`[gRPC] → ${ctx.method} (${ctx.requestBytes.byteLength} bytes)`);
    return true;
  }

  afterReceive(ctx: InterceptorContext): void {
    console.info(`[gRPC] ← ${ctx.method} status=${ctx.status.code} (${ctx.responseBytes.byteLength} bytes)`);
  }
}

/**
 * MetadataInterceptor – adds fixed metadata to every request
 */
export class MetadataInterceptor implements GrpcInterceptor {
  private readonly metadata: GrpcMetadata;

  constructor(metadata: GrpcMetadata) {
    this.metadata = metadata;
  }

  beforeSend(ctx: InterceptorContext): boolean {
    for (const [key, value] of this.metadata) {
      ctx.requestMetadata.add(key, value);
    }
    return true;
  }

  afterReceive(_ctx: InterceptorContext): void {
    // no-op
  }
}
