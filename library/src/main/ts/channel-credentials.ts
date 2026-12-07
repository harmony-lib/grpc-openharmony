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

import { fileIo as fs } from '@kit.CoreFileKit';
import { CallCredentials } from './call-credentials';
import { Buffer } from './wrapper/buffer';
import {
  CaCertificateUpdate,
  CaCertificateUpdateListener,
  CertificateProvider,
  IdentityCertificateUpdate,
  IdentityCertificateUpdateListener,
} from './certificate-provider';

/**
 * A callback that will receive the expected hostname and presented peer
 * certificate as parameters.
 *
 * NOTE: not supported by the gRPC C core transport on OpenHarmony. Passing
 * this option throws at channel creation time.
 */
export type CheckServerIdentityCallback = (
  hostname: string,
  cert: PeerCertificate
) => Error | undefined;

/** Minimal peer certificate description (type parity with upstream). */
export interface PeerCertificate {
  subject?: Record<string, string>;
  issuer?: Record<string, string>;
  subjectaltname?: string;
  valid_from?: string;
  valid_to?: string;
  fingerprint?: string;
  serialNumber?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/**
 * Additional peer verification options that can be set when creating
 * SSL credentials.
 */
export interface VerifyOptions {
  /**
   * Not supported on OpenHarmony (the C core performs its own hostname
   * verification). Passing it throws.
   */
  checkServerIdentity?: CheckServerIdentityCallback;
  /**
   * Not supported on OpenHarmony: the C core always verifies the server
   * certificate. Passing `false` throws.
   */
  rejectUnauthorized?: boolean;
}

/** A tls.createSecureContext()-like object (PEM strings or Buffers). */
export interface SecureContext {
  ca?: string | Buffer | (string | Buffer)[];
  key?: string | Buffer;
  cert?: string | Buffer;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/** PEM material extracted from credentials, consumed by the native layer. */
export interface NativeCredentialOptions {
  secure: boolean;
  pemRootCerts: string;
  pemPrivateKey: string;
  pemCertChain: string;
}

function bufferToString(value: string | Buffer): string {
  if (typeof value === 'string') {
    return value;
  }
  return value.toString('utf8');
}

/**
 * Accepts PEM content (string/Buffer) or a file path. A string that does not
 * look like PEM is treated as a path and read synchronously.
 */
function readPem(value: string | Buffer | null | undefined, friendlyName: string): string {
  if (value === null || value === undefined) {
    return '';
  }
  const text = bufferToString(value);
  if (text.indexOf('-----BEGIN') >= 0) {
    return text;
  }
  // Treat as a file path.
  try {
    const file = fs.openSync(text, fs.OpenMode.READ_ONLY);
    try {
      const stat = fs.statSync(text);
      const buf = new ArrayBuffer(stat.size);
      fs.readSync(file.fd, buf);
      const bytes = new Uint8Array(buf);
      let result = '';
      for (let i = 0; i < bytes.length; i++) {
        result += String.fromCharCode(bytes[i]);
      }
      return result;
    } finally {
      fs.closeSync(file);
    }
  } catch (e) {
    throw new Error(
      `Failed to read ${friendlyName}: not valid PEM content and not a readable file path (${text})`
    );
  }
}

function joinPem(values: (string | Buffer)[] | string | Buffer | undefined): string {
  if (values === undefined || values === null) {
    return '';
  }
  if (Array.isArray(values)) {
    return values.map(v => readPem(v, 'certificate')).join('\n');
  }
  return readPem(values, 'certificate');
}

function validateVerifyOptions(verifyOptions?: VerifyOptions): void {
  if (verifyOptions?.checkServerIdentity) {
    throw new Error(
      'checkServerIdentity is not supported by @ohos/grpc 2.x (gRPC C core transport)'
    );
  }
  if (verifyOptions?.rejectUnauthorized === false) {
    throw new Error(
      'rejectUnauthorized: false is not supported by @ohos/grpc 2.x; the gRPC C core always verifies the server certificate'
    );
  }
}

/**
 * A class that contains credentials for communicating over a channel, as well
 * as a set of per-call credentials, which are applied to every method call made
 * over a channel initialized with an instance of this class.
 */
export abstract class ChannelCredentials {
  protected callCredentials: CallCredentials;

  protected constructor(callCredentials?: CallCredentials) {
    this.callCredentials = callCredentials || CallCredentials.createEmpty();
  }
  /**
   * Returns a copy of this object with the included set of per-call credentials
   * expanded to include callCredentials.
   */
  abstract compose(callCredentials: CallCredentials): ChannelCredentials;

  /** Gets the set of per-call credentials associated with this instance. */
  _getCallCredentials(): CallCredentials {
    return this.callCredentials;
  }

  /** PEM material for the native channel (null for insecure channels). */
  abstract _getNativeOptions(): NativeCredentialOptions;

  /** Indicates whether this credentials object creates a secure channel. */
  abstract _isSecure(): boolean;

  /** Check whether two channel credentials objects are equal. */
  abstract _equals(other: ChannelCredentials): boolean;

  _ref(): void {
    // Do nothing by default
  }

  _unref(): void {
    // Do nothing by default
  }

  /**
   * Return a new ChannelCredentials instance with a given set of credentials.
   * The resulting instance can be used to construct a Channel that communicates
   * over TLS.
   *
   * Parameter order matches upstream @grpc/grpc-js (breaking change from
   * @ohos/grpc 1.x, which used (privateKey, certChain, rootCerts)).
   * Each PEM argument accepts PEM content (string/Buffer) or a file path.
   *
   * @param rootCerts The root certificate data.
   * @param privateKey The client certificate private key, if available.
   * @param certChain The client certificate key chain, if available.
   * @param verifyOptions Additional options to modify certificate verification
   */
  static createSsl(
    rootCerts?: string | Buffer | null,
    privateKey?: string | Buffer | null,
    certChain?: string | Buffer | null,
    verifyOptions?: VerifyOptions
  ): ChannelCredentials {
    if (privateKey && !certChain) {
      throw new Error(
        'Private key must be given with accompanying certificate chain'
      );
    }
    if (!privateKey && certChain) {
      throw new Error(
        'Certificate chain must be given with accompanying private key'
      );
    }
    validateVerifyOptions(verifyOptions);
    return new SecureChannelCredentialsImpl(
      readPem(rootCerts, 'root certificates'),
      readPem(privateKey, 'private key'),
      readPem(certChain, 'certificate chain'),
      verifyOptions ?? {}
    );
  }

  /**
   * Return a new ChannelCredentials instance with credentials created using
   * the provided secureContext ({ca, key, cert} PEM strings or Buffers).
   */
  static createFromSecureContext(
    secureContext: SecureContext,
    verifyOptions?: VerifyOptions
  ): ChannelCredentials {
    validateVerifyOptions(verifyOptions);
    return new SecureChannelCredentialsImpl(
      joinPem(secureContext.ca),
      readPem(secureContext.key, 'private key'),
      readPem(secureContext.cert, 'certificate chain'),
      verifyOptions ?? {}
    );
  }

  /**
   * Return a new ChannelCredentials instance with no credentials. The
   * resulting channel communicates over plaintext HTTP/2 (truly insecure —
   * in @ohos/grpc 1.x this was silently upgraded to TLS in some paths).
   */
  static createInsecure(): ChannelCredentials {
    return new InsecureChannelCredentialsImpl();
  }
}

class InsecureChannelCredentialsImpl extends ChannelCredentials {
  constructor() {
    super();
  }

  compose(callCredentials: CallCredentials): never {
    throw new Error('Cannot compose insecure credentials');
  }

  _getNativeOptions(): NativeCredentialOptions {
    return { secure: false, pemRootCerts: '', pemPrivateKey: '', pemCertChain: '' };
  }

  _isSecure(): boolean {
    return false;
  }

  _equals(other: ChannelCredentials): boolean {
    return other instanceof InsecureChannelCredentialsImpl;
  }
}

export class SecureChannelCredentialsImpl extends ChannelCredentials {
  constructor(
    private pemRootCerts: string,
    private pemPrivateKey: string,
    private pemCertChain: string,
    private verifyOptions: VerifyOptions
  ) {
    super();
  }

  compose(callCredentials: CallCredentials): ChannelCredentials {
    const combinedCallCredentials =
      this.callCredentials.compose(callCredentials);
    return new ComposedChannelCredentialsImpl(this, combinedCallCredentials);
  }

  _getNativeOptions(): NativeCredentialOptions {
    return {
      secure: true,
      pemRootCerts: this.pemRootCerts,
      pemPrivateKey: this.pemPrivateKey,
      pemCertChain: this.pemCertChain,
    };
  }

  _isSecure(): boolean {
    return true;
  }

  _equals(other: ChannelCredentials): boolean {
    if (this === other) {
      return true;
    }
    if (other instanceof SecureChannelCredentialsImpl) {
      return (
        this.pemRootCerts === other.pemRootCerts &&
        this.pemPrivateKey === other.pemPrivateKey &&
        this.pemCertChain === other.pemCertChain
      );
    }
    return false;
  }
}

class CertificateProviderChannelCredentialsImpl extends ChannelCredentials {
  private refcount: number = 0;
  private latestCaUpdate: CaCertificateUpdate | null = null;
  private latestIdentityUpdate: IdentityCertificateUpdate | null = null;
  private caCertificateUpdateListener: CaCertificateUpdateListener = this.handleCaCertificateUpdate.bind(this);
  private identityCertificateUpdateListener: IdentityCertificateUpdateListener = this.handleIdentityCertitificateUpdate.bind(this);
  constructor(
    private caCertificateProvider: CertificateProvider,
    private identityCertificateProvider: CertificateProvider | null,
    private verifyOptions: VerifyOptions | null
  ) {
    super();
    validateVerifyOptions(verifyOptions ?? undefined);
  }
  compose(callCredentials: CallCredentials): ChannelCredentials {
    const combinedCallCredentials =
      this.callCredentials.compose(callCredentials);
    return new ComposedChannelCredentialsImpl(this, combinedCallCredentials);
  }
  _getNativeOptions(): NativeCredentialOptions {
    return {
      secure: true,
      pemRootCerts: this.latestCaUpdate
        ? bufferToString(this.latestCaUpdate.caCertificate)
        : '',
      pemPrivateKey: this.latestIdentityUpdate
        ? bufferToString(this.latestIdentityUpdate.privateKey)
        : '',
      pemCertChain: this.latestIdentityUpdate
        ? bufferToString(this.latestIdentityUpdate.certificate)
        : '',
    };
  }
  _isSecure(): boolean {
    return true;
  }
  _equals(other: ChannelCredentials): boolean {
    if (this === other) {
      return true;
    }
    if (other instanceof CertificateProviderChannelCredentialsImpl) {
      return this.caCertificateProvider === other.caCertificateProvider &&
        this.identityCertificateProvider === other.identityCertificateProvider;
    }
    return false;
  }
  _ref(): void {
    if (this.refcount === 0) {
      this.caCertificateProvider.addCaCertificateListener(this.caCertificateUpdateListener);
      this.identityCertificateProvider?.addIdentityCertificateListener(this.identityCertificateUpdateListener);
    }
    this.refcount += 1;
  }
  _unref(): void {
    this.refcount -= 1;
    if (this.refcount === 0) {
      this.caCertificateProvider.removeCaCertificateListener(this.caCertificateUpdateListener);
      this.identityCertificateProvider?.removeIdentityCertificateListener(this.identityCertificateUpdateListener);
    }
  }

  private handleCaCertificateUpdate(update: CaCertificateUpdate | null) {
    this.latestCaUpdate = update;
  }

  private handleIdentityCertitificateUpdate(update: IdentityCertificateUpdate | null) {
    this.latestIdentityUpdate = update;
  }
}

export function createCertificateProviderChannelCredentials(
  caCertificateProvider: CertificateProvider,
  identityCertificateProvider: CertificateProvider | null,
  verifyOptions?: VerifyOptions
) {
  return new CertificateProviderChannelCredentialsImpl(
    caCertificateProvider,
    identityCertificateProvider,
    verifyOptions ?? null
  );
}

class ComposedChannelCredentialsImpl extends ChannelCredentials {
  constructor(
    private channelCredentials: ChannelCredentials,
    callCreds: CallCredentials
  ) {
    super(callCreds);
    if (!channelCredentials._isSecure()) {
      throw new Error('Cannot compose insecure credentials');
    }
  }
  compose(callCredentials: CallCredentials) {
    const combinedCallCredentials =
      this.callCredentials.compose(callCredentials);
    return new ComposedChannelCredentialsImpl(
      this.channelCredentials,
      combinedCallCredentials
    );
  }

  _getNativeOptions(): NativeCredentialOptions {
    return this.channelCredentials._getNativeOptions();
  }
  _isSecure(): boolean {
    return true;
  }
  _equals(other: ChannelCredentials): boolean {
    if (this === other) {
      return true;
    }
    if (other instanceof ComposedChannelCredentialsImpl) {
      return (
        this.channelCredentials._equals(other.channelCredentials) &&
        this.callCredentials._equals(other.callCredentials)
      );
    }
    return false;
  }
}