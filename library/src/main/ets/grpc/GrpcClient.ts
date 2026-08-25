/**
 * GrpcClient – gRPC 调用的顶层便捷门面
 *
 * 使用示例：
 *   const client = GrpcClient.builder('192.168.1.100:8088')
 *     .withCredentials(ChannelCredentials.Insecure())
 *     .withDefaultTimeout(5000)
 *     .addInterceptor(new LoggingInterceptor())
 *     .build();
 *
 *   // 一元调用
 *   const response = await client.unaryCall('/pkg.Svc/Add', requestBytes);
 *
 *   // 流式调用
 *   const stream = client.createStream('/pkg.Svc/Chat');
 */

import nativeModule from 'liblibrary.so';
import { GrpcChannel, ChannelOptions } from './GrpcChannel';
import { GrpcCall, CallOptions, UnaryCallResult } from './GrpcCall';
import { GrpcStream } from './GrpcStream';
import { GrpcMetadata } from './GrpcMetadata';
import { GrpcStatus, GrpcStatusCode } from './GrpcStatus';
import { ChannelCredentials } from './GrpcCredentials';
import { GrpcInterceptor } from './GrpcInterceptor';

/**
 * 客户端配置选项
 *
 * @property credentials          通道凭证
 * @property defaultTimeoutMs     默认调用超时时间（毫秒）
 * @property channelOptions       通道配置选项
 * @property interceptors         拦截器列表
 * @property maxReceiveMessageSize 最大接收消息大小（字节）
 * @property maxSendMessageSize   最大发送消息大小（字节）
 * @property userAgent            用户代理字符串
 */
export interface ClientOptions {
  credentials?: ChannelCredentials;
  defaultTimeoutMs?: number;
  channelOptions?: ChannelOptions;
  interceptors?: GrpcInterceptor[];
  maxReceiveMessageSize?: number;
  maxSendMessageSize?: number;
  userAgent?: string;
}

/**
 * GrpcClient 构建器，支持链式配置
 *
 * 使用 builder 模式逐步配置客户端参数，最后调用 build() 创建实例。
 */
export class GrpcClientBuilder {
  private target: string;
  private _credentials: ChannelCredentials = ChannelCredentials.Insecure();
  private _defaultTimeoutMs: number = 10000;
  private _channelOptions: ChannelOptions = {};
  private _interceptors: GrpcInterceptor[] = [];

  constructor(target: string) {
    this.target = target;
  }

  withCredentials(credentials: ChannelCredentials): GrpcClientBuilder {
    this._credentials = credentials;
    return this;
  }

  withDefaultTimeout(ms: number): GrpcClientBuilder {
    this._defaultTimeoutMs = ms;
    return this;
  }

  withChannelOptions(options: ChannelOptions): GrpcClientBuilder {
    this._channelOptions = options;
    return this;
  }

  addInterceptor(interceptor: GrpcInterceptor): GrpcClientBuilder {
    this._interceptors.push(interceptor);
    return this;
  }

  withMaxReceiveMessageSize(bytes: number): GrpcClientBuilder {
    this._channelOptions.maxReceiveMessageSize = bytes;
    return this;
  }

  withMaxSendMessageSize(bytes: number): GrpcClientBuilder {
    this._channelOptions.maxSendMessageSize = bytes;
    return this;
  }

  withUserAgent(ua: string): GrpcClientBuilder {
    this._channelOptions.userAgentPrefix = ua;
    return this;
  }

  build(): GrpcClient {
    return new GrpcClient(this.target, {
      credentials: this._credentials,
      defaultTimeoutMs: this._defaultTimeoutMs,
      channelOptions: this._channelOptions,
      interceptors: this._interceptors,
    });
  }
}

/**
 * GrpcClient – gRPC 调用的主入口
 *
 * 封装通道、客户端和原生句柄的生命周期管理，
 * 提供一元调用和流式调用的高层接口。
 */
export class GrpcClient {
  private handle: number;
  private channel: GrpcChannel;
  private options: ClientOptions;

  constructor(target: string, options: ClientOptions = {}) {
    this.options = options;
    this.channel = GrpcChannel.create(
      target,
      options.credentials || ChannelCredentials.Insecure(),
      options.channelOptions || {}
    );

    // Create native client
    const nativeOpts: Record<string, Object> = {};
    if (options.credentials) {
      nativeOpts.credentials = options.credentials.type;
      if (options.credentials.sslOptions) {
        Object.assign(nativeOpts, options.credentials.sslOptions);
      }
    }
    if (options.defaultTimeoutMs) {
      nativeOpts.defaultTimeoutMs = options.defaultTimeoutMs;
    }

    this.handle = nativeModule.clientCreate(target, nativeOpts);
  }

  /**
   * Create a builder for GrpcClient
   */
  static builder(target: string): GrpcClientBuilder {
    return new GrpcClientBuilder(target);
  }

  /**
   * Make a unary call
   */
  async unaryCall(
    method: string,
    request: Uint8Array,
    options: CallOptions = {}
  ): Promise<Uint8Array> {
    const nativeOpts: Record<string, Object> = {};
    if (options.timeoutMs) {
      nativeOpts.timeoutMs = options.timeoutMs;
    }
    if (options.metadata) {
      nativeOpts.metadata = options.metadata.toObject();
    }

    return nativeModule.clientUnaryCall(
      this.handle, method, request, nativeOpts
    ) as Promise<Uint8Array>;
  }

  /**
   * Create a streaming call
   */
  createStream(method: string, options: CallOptions = {}): GrpcStream {
    const nativeOpts: Record<string, Object> = {};
    if (options.timeoutMs) {
      nativeOpts.timeoutMs = options.timeoutMs;
    }

    const streamHandle = nativeModule.clientCreateStream(
      this.handle, method, nativeOpts
    );
    const call = new GrpcCall(streamHandle);
    return new GrpcStream(call);
  }

  /**
   * Get the underlying channel
   */
  getChannel(): GrpcChannel {
    return this.channel;
  }

  /**
   * Shutdown the client and release resources
   */
  shutdown(): void {
    nativeModule.clientShutdown(this.handle);
    this.channel.destroy();
  }
}
