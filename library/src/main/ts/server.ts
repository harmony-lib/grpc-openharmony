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
 * Server-side gRPC is NOT supported by @ohos/grpc 2.x: the gRPC C core
 * transport used on OpenHarmony is client-only. The types below are kept for
 * compile-time compatibility (e.g. ServiceDefinition, generated code), but
 * constructing or using a Server throws a clear error.
 */

import { ServiceDefinition } from './make-client';
import { ChannelOptions } from './channel-options';
import {
  HandleCall,
  Handler,
  ServerDuplexStream,
  ServerReadableStream,
  ServerUnaryCall,
  ServerWritableStream,
  sendUnaryData,
} from './server-call';
import { ServerCredentials } from './server-credentials';
import { ServerInterceptor } from './server-interceptors';

const SERVER_UNSUPPORTED_MESSAGE =
  'Server-side gRPC is not supported by @ohos/grpc 2.x (client-only gRPC C core transport). ' +
  'Run the server on another platform (e.g. Node.js with @grpc/grpc-js).';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type UntypedHandleCall = HandleCall<any, any>;
export interface UntypedServiceImplementation {
  [name: string]: UntypedHandleCall;
}

export interface ServerOptions extends ChannelOptions {
  interceptors?: ServerInterceptor[];
}

export interface ConnectionInjector {
  injectConnection(connection: any): void;
  drain(graceTimeMs: number): void;
  destroy(): void;
}

export class Server {
  constructor(_options?: ServerOptions) {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  addService(
    _service: ServiceDefinition,
    _implementation: UntypedServiceImplementation
  ): void {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  removeService(_service: ServiceDefinition): void {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  bindAsync(
    _port: string,
    _credentials: ServerCredentials,
    _callback: (error: Error | null, port: number) => void
  ): void {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  unbind(_port: string): void {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  start(): void {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  tryShutdown(_callback: (error?: Error) => void): void {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  forceShutdown(): void {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  registerInterceptor(_interceptor: ServerInterceptor): void {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// Re-exported for convenience (type-only usage in shared code).
export type {
  Handler,
  ServerUnaryCall,
  ServerReadableStream,
  ServerWritableStream,
  ServerDuplexStream,
  sendUnaryData,
};