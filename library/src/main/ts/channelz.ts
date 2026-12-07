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

/**
 * Channelz is not implemented by the native gRPC C core transport on
 * OpenHarmony. The reference types are kept (Channel.getChannelzRef returns
 * a placeholder); the service definition/handler factories throw.
 */

import { ServiceDefinition } from './make-client';
import { UntypedServiceImplementation } from './server';

export interface ChannelRef {
  id: number;
  name: string;
}

export interface SubchannelRef {
  id: number;
  name: string;
}

export interface ServerRef {
  id: number;
  name: string;
}

export interface SocketRef {
  id: number;
  name: string;
}

const CHANNELZ_UNSUPPORTED_MESSAGE =
  'Channelz is not supported by @ohos/grpc 2.x (native gRPC C core transport).';

export function getChannelzServiceDefinition(): ServiceDefinition {
  throw new Error(CHANNELZ_UNSUPPORTED_MESSAGE);
}

export function getChannelzHandlers(): UntypedServiceImplementation {
  throw new Error(CHANNELZ_UNSUPPORTED_MESSAGE);
}

/** Kept for API compatibility; channelz registration is a no-op. */
export function setup(): void {}