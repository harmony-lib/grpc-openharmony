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

import buffer from '@ohos.buffer';
import { CallCredentials } from './call-credentials';
import { Buffer } from './wrapper/buffer';

/**
 * A callback that will receive the expected hostname and presented peer
 * certificate as parameters. The callback should return an error to
 * indicate that the presented certificate is considered invalid and
 * otherwise returned undefined.
 *
 * NOTE: not supported by the gRPC C core transport on OpenHarmony. Passing
 * this option throws when the credentials are created.
 */
export type CheckServerIdentityCallback = (
  hostname: string,
  cert: PeerCertificate
) => Error | undefined;

/** Peer certificate description (stands in for Node's `tls.PeerCertificate`). */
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

/**
 * TLS context material, in the place of the `tls.createSecureContext()`
 * result upstream (OpenHarmony has no `tls` module). `ca`, `key` and `cert`
 * are PEM strings or Buffers, as in Node's `SecureContextOptions`.
 */
export interface SecureContext {
  ca?: string | Buffer | (string | Buffer)[];
  key?: string | Buffer;
  cert?: string | Buffer;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/** @internal PEM material extracted from credentials, consumed by the native layer. */
interface NativeCredentialOptions {
  secure: boolean;
  pemRootCerts: string;
  pemPrivateKey: string;
  pemCertChain: string;
}

function verifyIsBufferOrNull(obj: Buffer | null | undefined, friendlyName: string): void {
  if (obj && !buffer.isBuffer(obj)) {
    throw new TypeError(`${friendlyName}, if provided, must be a Buffer.`);
  }
}

/** PEM text of a Buffer (null/undefined = no material). */
function pemOf(value: Buffer | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  return buffer.isBuffer(value) ? value.toString('utf8') : String(value);
}

function joinPem(
  values: (string | Buffer)[] | string | Buffer | undefined
): string {
  if (values === undefined) {
    return '';
  }
  if (Array.isArray(values)) {
    return values.map(v => pemOf(v as Buffer)).join('\n');
  }
  return typeof values === 'string' ? values : pemOf(values);
}

function validateVerifyOptions(verifyOptions?: VerifyOptions): void {
  if (verifyOptions?.checkServerIdentity) {
    throw new Error(
      'checkServerIdentity is not supported by @ohos/grpc (gRPC C core transport)'
    );
  }
  if (verifyOptions?.rejectUnauthorized === false) {
    throw new Error(
      'rejectUnauthorized: false is not supported by @ohos/grpc; the gRPC C core always verifies the server certificate'
    );
  }
}

/**
 * A class that contains credentials for communicating over a channel, as well
 * as a set of per-call credentials, which are applied to every method call made
 * over a channel initialized with an instance of this class.
 */
export abstract class ChannelCredentials {
  protected callCredentials: CallCredentials = CallCredentials.createEmpty();

  protected constructor(callCredentials?: CallCredentials) {
    this.callCredentials = callCredentials || CallCredentials.createEmpty();
  }
  /**
   * Returns a copy of this object with the included set of per-call credentials
   * expanded to include callCredentials.
   * @param callCredentials A CallCredentials object to associate with this
   * instance.
   */
  compose(callCredentials: CallCredentials): ChannelCredentials {
    return new ComposedChannelCredentialsImpl(this, callCredentials);
  }

  /** Gets the set of per-call credentials associated with this instance. */
  _getCallCredentials(): CallCredentials {
    return this.callCredentials;
  }

  /** PEM material for the native channel (null for insecure channels). */
  abstract _getNativeOptions(): NativeCredentialOptions;

  /**
   * Indicates whether this credentials object creates a secure channel.
   */
  abstract _isSecure(): boolean;

  /**
   * Check whether two channel credentials objects are equal. Two secure
   * credentials are equal if they were constructed with the same parameters.
   * @param other The other ChannelCredentials Object
   */
  abstract _equals(other: ChannelCredentials): boolean;

  /**
   * Return a new ChannelCredentials instance with a given set of credentials.
   * The resulting instance can be used to construct a Channel that communicates
   * over TLS. With no `rootCerts`, the root certificates of the system
   * store are used.
   * @param rootCerts The root certificate data.
   * @param privateKey The client certificate private key, if available.
   * @param certChain The client certificate key chain, if available.
   * @param verifyOptions Additional options to modify certificate verification
   */
  static createSsl(
    rootCerts?: Buffer | null,
    privateKey?: Buffer | null,
    certChain?: Buffer | null,
    verifyOptions?: VerifyOptions
  ): ChannelCredentials {
    verifyIsBufferOrNull(rootCerts, 'Root certificate');
    verifyIsBufferOrNull(privateKey, 'Private key');
    verifyIsBufferOrNull(certChain, 'Certificate chain');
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
      pemOf(rootCerts),
      pemOf(privateKey),
      pemOf(certChain),
      verifyOptions ?? {}
    );
  }

  /**
   * Return a new ChannelCredentials instance with credentials created using
   * the provided secureContext (`{ca, key, cert}` PEM strings or Buffers, see
   * SecureContext). gRPC will not override anything in the provided
   * secureContext.
   * @param secureContext The TLS context material.
   * @param verifyOptions Additional options to modify certificate verification
   */
  static createFromSecureContext(
    secureContext: SecureContext,
    verifyOptions?: VerifyOptions
  ): ChannelCredentials {
    validateVerifyOptions(verifyOptions);
    return new SecureChannelCredentialsImpl(
      joinPem(secureContext.ca),
      joinPem(secureContext.key),
      joinPem(secureContext.cert),
      verifyOptions ?? {}
    );
  }

  /**
   * Return a new ChannelCredentials instance with no credentials. The
   * resulting channel communicates over plaintext HTTP/2.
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

class SecureChannelCredentialsImpl extends ChannelCredentials {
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