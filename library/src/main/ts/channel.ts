/*
 * Copyright 2024 gRPC authors.
 *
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
 *
 */

import {
  grpcChannelCreate as channelCreate,
  grpcChannelGetState as channelGetState,
  grpcChannelWatchState as channelWatchState,
  grpcChannelDestroy as channelDestroy,
  NativeChannelOptions,
} from 'libgrpc_napi.so';
import { CallCredentials } from './call-credentials';
import { ChannelCredentials } from './channel-credentials';
import { ChannelOptions } from './channel-options';
import { ChannelRef, registerChannelz, unregisterChannelzRef } from './channelz';
import { ServerSurfaceCall } from './server-call';
import { ConnectivityState } from './connectivity-state';
import { Call } from './call-interface';
import { Deadline } from './deadline';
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
   * Create a call object. Call is an opaque type that is used by the Client
   * class.
   * @param method The full method string to request.
   * @param deadline The call deadline
   * @param host A host string override for making the request
   * @param parentCall A server call to propagate some information from
   * @param propagateFlags A bitwise combination of elements of grpc.propagate
   *     that indicates what information to propagate from parentCall.
   */
  createCall(
    method: string,
    deadline: Deadline,
    host: string | null | undefined,
    parentCall: ServerSurfaceCall | null,
    propagateFlags: number | null | undefined
  ): Call;
  getChannelzRef(): ChannelRef;
}

export class ChannelImplementation implements Channel {
  private readonly target: string;
  private readonly options: ChannelOptions;
  private readonly credentials: ChannelCredentials;
  private readonly channelzRef: ChannelRef;
  private handle: number | null = null;

  constructor(
    target: string,
    credentials: ChannelCredentials,
    options: ChannelOptions
  ) {
    if (typeof target !== 'string') {
      throw new TypeError('Channel target must be a string');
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
    this.options = Object.assign({}, options);
    this.target = target;
    this.credentials = credentials;

    const credentialOptions = credentials._getNativeOptions();
    const nativeOptions: NativeChannelOptions = {
      secure: credentialOptions.secure,
      pemRootCerts: credentialOptions.pemRootCerts,
      pemPrivateKey: credentialOptions.pemPrivateKey,
      pemCertChain: credentialOptions.pemCertChain,
    };
    // Channel options reach the C core by name: every `grpc.*` option with a
    // string or integer value is forwarded and the core applies the ones it
    // knows (unknown names are ignored there). `grpc-node.*` options only
    // exist in the pure-JS implementation upstream and are skipped here.
    const argKeys: string[] = [];
    const argValues: Array<number | string> = [];
    const keys = Object.keys(this.options);
    for (const key of keys) {
      const value = this.options[key];
      if (key.indexOf('grpc.') !== 0) {
        continue;
      }
      if (typeof value === 'string' || typeof value === 'number') {
        argKeys.push(key);
        argValues.push(value);
      }
    }
    nativeOptions.argKeys = argKeys;
    nativeOptions.argValues = argValues;
    this.handle = channelCreate(target, nativeOptions);
    this.channelzRef = registerChannelz(target);
  }

  close() {
    if (this.handle !== null) {
      channelDestroy(this.handle);
      this.handle = null;
      unregisterChannelzRef(this.channelzRef);
    }
  }

  getTarget() {
    return this.target;
  }

  getConnectivityState(tryToConnect: boolean) {
    if (this.handle === null) {
      return ConnectivityState.SHUTDOWN;
    }
    return channelGetState(this.handle, tryToConnect) as ConnectivityState;
  }

  watchConnectivityState(
    currentState: ConnectivityState,
    deadline: Date | number,
    callback: (error?: Error) => void
  ): void {
    if (this.handle === null) {
      throw new Error('Channel has been shut down');
    }
    const deadlineMs =
      deadline instanceof Date ? deadline.getTime() : deadline;
    const timeoutMs = Math.max(deadlineMs - Date.now(), 0);
    if (deadlineMs !== Infinity && timeoutMs === 0) {
      // Nothing can change before a deadline that has already passed.
      setTimeout(
        () => callback(new Error('Deadline passed without connectivity state change')),
        0
      );
      return;
    }
    let watch: Promise<number>;
    try {
      watch = channelWatchState(
        this.handle,
        currentState,
        timeoutMs === Infinity ? 0 : timeoutMs
      );
    } catch (e) {
      callback(e instanceof Error ? e : new Error(String(e)));
      return;
    }
    watch.then(
      (state: number) => {
        if (this.handle === null) {
          callback(new Error('Channel has been shut down'));
        } else if (state === currentState) {
          callback(new Error('Deadline passed without connectivity state change'));
        } else {
          callback();
        }
      },
      (err: Error) => {
        callback(err instanceof Error ? err : new Error(String(err)));
      }
    );
  }

  createCall(
    method: string,
    deadline: Deadline,
    host: string | null | undefined,
    parentCall: ServerSurfaceCall | null,
    propagateFlags: number | null | undefined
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
      throw new Error('Channel has been shut down');
    }
    // parentCall / propagateFlags: server-side calls are not supported on
    // OpenHarmony, so there is nothing to propagate from a parent call.
    const call = new NativeCall(this.handle, this.target, method, deadline, host);
    // Call credentials composed into the channel credentials apply to every
    // call made on the channel (upstream applies them in the call stream
    // constructor).
    const channelCallCredentials = this.credentials._getCallCredentials();
    if (!CallCredentials.createEmpty()._equals(channelCallCredentials)) {
      call.setCredentials(channelCallCredentials);
    }
    return call;
  }

  getChannelzRef(): ChannelRef {
    return this.channelzRef;
  }
}
