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
 * Server credentials are not supported by @ohos/grpc 2.x (client-only
 * transport). Types are kept for compile-time compatibility; factory
 * methods throw a clear error.
 */

import { Buffer } from './wrapper/buffer';
import { ServerInterceptor } from './server-interceptors';
import {
  CertificateProvider,
} from './certificate-provider';

const SERVER_UNSUPPORTED_MESSAGE =
  'Server-side gRPC is not supported by @ohos/grpc 2.x (client-only gRPC C core transport).';

export interface KeyCertPair {
  private_key: Buffer;
  cert_chain: Buffer;
}

export interface SecureContextWatcher {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (context: any): void;
}

export abstract class ServerCredentials {
  abstract _isSecure(): boolean;
  abstract _equals(other: ServerCredentials): boolean;

  static createInsecure(): ServerCredentials {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }

  static createSsl(
    _rootCerts: Buffer | null,
    _keyCertPairs: KeyCertPair[],
    _checkClientCertificate = false
  ): ServerCredentials {
    throw new Error(SERVER_UNSUPPORTED_MESSAGE);
  }
}

export function createCertificateProviderServerCredentials(
  _caCertificateProvider: CertificateProvider,
  _identityCertificateProvider: CertificateProvider | null,
  _requireClientCertificate: boolean
): ServerCredentials {
  throw new Error(SERVER_UNSUPPORTED_MESSAGE);
}

export function createServerCredentialsWithInterceptors(
  _credentials: ServerCredentials,
  _interceptors: ServerInterceptor[]
): ServerCredentials {
  throw new Error(SERVER_UNSUPPORTED_MESSAGE);
}