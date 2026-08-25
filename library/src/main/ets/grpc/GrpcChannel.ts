/**
 * GrpcChannel – 封装原生 gRPC 通道，提供连接管理功能
 *
 * 通过 NAPI 调用底层 C++ 实现，管理与 gRPC 服务端的连接生命周期，
 * 支持连接状态查询、状态变化等待和 RPC 调用创建。
 */

import nativeModule from 'liblibrary.so';
import { ChannelCredentials } from './GrpcCredentials';

/**
 * 通道连接状态枚举（对应 grpc_connectivity_state）
 *
 * - IDLE: 空闲状态，未尝试连接
 * - CONNECTING: 正在建立连接
 * - READY: 连接就绪，可发送 RPC
 * - TRANSIENT_FAILURE: 临时连接失败，将自动重试
 * - SHUTDOWN: 通道已关闭
 */
export enum ChannelState {
  IDLE = 0,
  CONNECTING = 1,
  READY = 2,
  TRANSIENT_FAILURE = 3,
  SHUTDOWN = 4,
}

/**
 * 通道配置选项
 *
 * @property defaultTimeoutMs       默认调用超时时间（毫秒）
 * @property enableRetry            是否启用自动重试
 * @property maxReceiveMessageSize  最大接收消息大小（字节）
 * @property maxSendMessageSize     最大发送消息大小（字节）
 * @property userAgentPrefix        用户代理前缀
 */
export interface ChannelOptions {
  defaultTimeoutMs?: number;
  enableRetry?: boolean;
  maxReceiveMessageSize?: number;
  maxSendMessageSize?: number;
  userAgentPrefix?: string;
}

/**
 * GrpcChannel – 管理与 gRPC 服务端的连接
 *
 * 通过原生句柄引用底层 C++ 通道对象，提供连接状态管理和调用创建功能。
 * 使用 create() 工厂方法创建实例，使用 destroy() 释放资源。
 */
export class GrpcChannel {
  private handle: number;
  private _target: string;
  private _options: ChannelOptions;
  private destroyed: boolean = false;

  private constructor(handle: number, target: string, options: ChannelOptions) {
    this.handle = handle;
    this._target = target;
    this._options = options;
  }

  /**
   * 创建到指定目标的新通道
   *
   * @param target      服务端地址，格式为 "host:port"
   * @param credentials 通道凭证，默认为不安全连接
   * @param options     通道配置选项
   * @returns 新创建的通道实例
   */
  static create(
    target: string,
    credentials: ChannelCredentials = ChannelCredentials.Insecure(),
    options: ChannelOptions = {}
  ): GrpcChannel {
    const credsHandle = credentials.type === 'ssl' ? 1 : 0;
    const handle = nativeModule.channelCreate(target, credsHandle, options);
    return new GrpcChannel(handle, target, options);
  }

  /**
   * 获取当前连接状态
   *
   * @param tryToConnect 若为 true，当通道处于 IDLE 状态时会尝试发起连接
   * @returns 当前连接状态
   */
  getState(tryToConnect: boolean = false): ChannelState {
    this.ensureNotDestroyed();
    return nativeModule.channelGetState(this.handle, tryToConnect) as ChannelState;
  }

  /**
   * 等待连接状态发生变化
   *
   * @param lastObserved 上次观察到的状态
   * @param timeoutMs    超时时间（毫秒），默认 5000ms
   * @returns 变化后的新状态，超时则返回 lastObserved
   */
  waitForStateChange(
    lastObserved: ChannelState,
    timeoutMs: number = 5000
  ): ChannelState {
    this.ensureNotDestroyed();
    return nativeModule.channelWaitForStateChange(
      this.handle, lastObserved, timeoutMs
    ) as ChannelState;
  }

  /**
   * 获取目标地址
   */
  get target(): string {
    return this._target;
  }

  /**
   * 获取通道配置选项
   */
  get options(): ChannelOptions {
    return this._options;
  }

  /**
   * 获取原生句柄（仅供内部使用）
   */
  get nativeHandle(): number {
    return this.handle;
  }

  /**
   * 销毁通道并释放原生资源
   *
   * 销毁后不可再使用该通道实例。
   */
  destroy(): void {
    if (!this.destroyed) {
      nativeModule.channelDestroy(this.handle);
      this.destroyed = true;
    }
  }

  private ensureNotDestroyed(): void {
    if (this.destroyed) {
      throw new Error('Channel has been destroyed');
    }
  }
}
