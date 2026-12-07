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
  grpcChannelCreate as channelCreate,
  grpcChannelGetState as channelGetState,
  grpcChannelDestroy as channelDestroy,
  NativeChannelOptions,
} from 'liblibrary.so';
import { ChannelCredentials } from './channel-credentials';
import { ChannelOptions } from './channel-options';
import { ServerSurfaceCall } from './server-call';
import { ConnectivityState } from './connectivity-state';
import { ChannelRef } from './channelz';
import { Call } from './call-interface';
import { Deadline, getRelativeTimeout } from './deadline';
import { NativeCall } from './native-call';

/**
 * An interface that represents a communication channel to a server specified
 * by a given address.
 */
export interface Channel {
  /**
   * Close the channel. This has the same functionality as the existing
   * grpc.Client.prototype.close
   */
  close(): void;
  /**
   * Return the target that this channel connects to
   */
  getTarget(): string;
  /**
   * Get the channel's current connectivity state.
   * @param tryToConnect If true, the channel will start connecting if it is
   *     idle. Otherwise, idle channels will only start connecting when a
   *     call starts.
   */
  getConnectivityState(tryToConnect: boolean): ConnectivityState;
  /**
   * Watch for connectivity state changes.
   * @param currentState The state to watch for transitions from. This should
   *     always be populated by calling getConnectivityState immediately
   *     before.
   * @param deadline A deadline for waiting for a state change
   * @param callback Called with no error when a state change, or with an
   *     error if the deadline passes without a state change.
   */
  watchConnectivityState(
    currentState: ConnectivityState,
    deadline: Date | number,
    callback: (error?: Error) => void
  ): void;
  /**
   * Get the channelz reference object for this channel. Channelz is not
   * implemented by the native transport; the returned value is a placeholder.
   */
  getChannelzRef(): ChannelRef;
  /**
   * Create a call object. Call is an opaque type that is used by the Client
   * class.
   * @param method The full method string to request.
   * @param deadline The call deadline
   * @param host A host string override for making the request
   * @param parentCall A server call to propagate some information from
   * @param propagateFlags A bitwise combination of elements of grpc.propagate
   *     that indicates what information to propagate from parentCall.
   * @param waitForReady If true, the call waits for the channel to be ready
   *     instead of failing fast with UNAVAILABLE.
   */
  createCall(
    method: string,
    deadline: Deadline,
    host: string | null | undefined,
    parentCall: ServerSurfaceCall | null,
    propagateFlags: number | null | undefined,
    waitForReady?: boolean
  ): Call;

  /**
   * Returns the channel options used when creating this channel.
   */
  getOptions(): ChannelOptions;
}

const CONNECTIVITY_POLL_INTERVAL_MS = 200;

export class ChannelImplementation implements Channel {
  private readonly target: string;
  private readonly options: ChannelOptions;
  private handle: number | null = null;
  private closed = false;

  constructor(
    target: string,
    credentials: ChannelCredentials,
    options: ChannelOptions
  ) {
    this.options = Object.assign({}, options);
    if (typeof target !== 'string') {
      throw new TypeError('Channel target must be a string');
    }
    if (target.trim() === '') {
      throw new TypeError(
        "Channel target must be a non-empty string, e.g. 'host:port'"
      );
    }
    if (!(credentials instanceof ChannelCredentials)) {
      throw new TypeError(
        'Channel credentials must be a ChannelCredentials object'
      );
    }
    if (options) {
      if (typeof options !== 'object') {
        throw new TypeError('Channel options must be an object');
      }
    }
    this.target = target;

    const credentialOptions = credentials._getNativeOptions();
    const nativeOptions: NativeChannelOptions = {
      secure: credentialOptions.secure,
      pemRootCerts: credentialOptions.pemRootCerts,
      pemPrivateKey: credentialOptions.pemPrivateKey,
      pemCertChain: credentialOptions.pemCertChain,
    };
    const opt = this.options;
    if (typeof opt['grpc.max_receive_message_length'] === 'number') {
      nativeOptions.maxReceiveMessageSize = opt['grpc.max_receive_message_length'];
    }
    if (typeof opt['grpc.max_send_message_length'] === 'number') {
      nativeOptions.maxSendMessageSize = opt['grpc.max_send_message_length'];
    }
    if (typeof opt['grpc.primary_user_agent'] === 'string') {
      nativeOptions.userAgent = opt['grpc.primary_user_agent'];
    }
    if (typeof opt['grpc.default_authority'] === 'string') {
      nativeOptions.defaultAuthority = opt['grpc.default_authority'];
    }
    if (typeof opt['grpc.ssl_target_name_override'] === 'string') {
      nativeOptions.sslTargetNameOverride = opt['grpc.ssl_target_name_override'];
    }
    if (typeof opt['grpc.keepalive_time_ms'] === 'number') {
      nativeOptions.keepaliveTimeMs = opt['grpc.keepalive_time_ms'];
    }
    if (typeof opt['grpc.keepalive_timeout_ms'] === 'number') {
      nativeOptions.keepaliveTimeoutMs = opt['grpc.keepalive_timeout_ms'];
    }
    if (typeof opt['grpc.keepalive_permit_without_calls'] === 'number') {
      nativeOptions.keepalivePermitWithoutCalls =
        opt['grpc.keepalive_permit_without_calls'] !== 0;
    }
    if (typeof opt['grpc.max_concurrent_streams'] === 'number') {
      nativeOptions.maxConcurrentStreams = opt['grpc.max_concurrent_streams'];
    }
    if (typeof opt['grpc.initial_reconnect_backoff_ms'] === 'number') {
      nativeOptions.initialReconnectBackoffMs =
        opt['grpc.initial_reconnect_backoff_ms'];
    }
    if (typeof opt['grpc.max_reconnect_backoff_ms'] === 'number') {
      nativeOptions.maxReconnectBackoffMs = opt['grpc.max_reconnect_backoff_ms'];
    }
    if (typeof opt['grpc.client_idle_timeout_ms'] === 'number') {
      nativeOptions.clientIdleTimeoutMs = opt['grpc.client_idle_timeout_ms'];
    }
    // Note: options such as grpc-node.compatible_error_format,
    // grpc.enable_retries and fdReuse-related settings from 1.x are accepted
    // but ignored: errors always use the upstream format and the C core
    // handles connection management natively.

    credentials._ref();
    try {
      this.handle = channelCreate(target, nativeOptions);
    } catch (e) {
      credentials._unref();
      throw e;
    }
  }

  close() {
    if (this.closed) {
      return;
    }
    this.closed = true;
    if (this.handle !== null) {
      channelDestroy(this.handle);
      this.handle = null;
    }
  }

  getTarget() {
    return this.target;
  }

  getConnectivityState(tryToConnect: boolean) {
    if (this.handle === null) {
      throw new Error('Channel has been closed');
    }
    return channelGetState(this.handle, tryToConnect) as ConnectivityState;
  }

  watchConnectivityState(
    currentState: ConnectivityState,
    deadline: Date | number,
    callback: (error?: Error) => void
  ): void {
    if (this.handle === null) {
      throw new Error('Channel has been closed');
    }
    const handle = this.handle;
    const deadlineMs =
      deadline instanceof Date ? deadline.getTime() : deadline;
    const poll = () => {
      if (this.closed || this.handle === null) {
        callback(new Error('Channel has been closed'));
        return;
      }
      const newState = channelGetState(handle, false) as ConnectivityState;
      if (newState !== currentState) {
        callback();
        return;
      }
      if (new Date().getTime() >= deadlineMs) {
        callback(new Error('Deadline passed without connectivity state change'));
        return;
      }
      setTimeout(poll, CONNECTIVITY_POLL_INTERVAL_MS);
    };
    setTimeout(poll, CONNECTIVITY_POLL_INTERVAL_MS);
  }

  getChannelzRef(): ChannelRef {
    return { id: -1, name: this.target };
  }

  createCall(
    method: string,
    deadline: Deadline,
    host: string | null | undefined,
    parentCall: ServerSurfaceCall | null,
    propagateFlags: number | null | undefined,
    waitForReady?: boolean
  ): Call {
    if (typeof method !== 'string') {
      throw new TypeError('Channel#createCall: method must be a string');
    }
    if (!(typeof deadline === 'number' || deadline instanceof Date)) {
      throw new TypeError(
        'Channel#createCall: deadline must be a number or Date'
      );
    }
    if (this.handle === null) {
      throw new Error('Channel has been closed');
    }
    // parentCall / propagateFlags: server-side calls are not supported on
    // OpenHarmony, so there is nothing to propagate.
    return new NativeCall(
      this.handle,
      this.target,
      method,
      deadline,
      host,
      waitForReady ?? false
    );
  }

  getOptions(): ChannelOptions {
    return this.options;
  }
}