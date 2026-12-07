// ===========================================================================
// libgrpc_napi.so — gRPC C core NAPI bridge (type declarations)
//
// Used by @ohos/grpc's TS facade (channel.ts / native-call.ts). Applications
// should use the `grpc` namespace exported from '@ohos/grpc' instead.
//
// Concurrency model: every function is non-blocking on the JS thread. Call
// operations return a Promise that is settled when the gRPC completion thread
// reports the batch result. Handles are opaque numbers (never 0).
// ===========================================================================

/** Options accepted by grpcChannelCreate. All fields optional. */
export interface NativeChannelOptions {
  secure?: boolean;
  pemRootCerts?: string;
  pemPrivateKey?: string;
  pemCertChain?: string;
  maxReceiveMessageSize?: number;
  maxSendMessageSize?: number;
  userAgent?: string;
  defaultAuthority?: string;
  sslTargetNameOverride?: string;
  keepaliveTimeMs?: number;
  keepaliveTimeoutMs?: number;
  keepalivePermitWithoutCalls?: boolean;
  maxConcurrentStreams?: number;
  initialReconnectBackoffMs?: number;
  maxReconnectBackoffMs?: number;
  clientIdleTimeoutMs?: number;
}

/** Final status of a call, returned by grpcCallFinish. */
export interface NativeStatus {
  code: number;
  details: string;
  metadata: Record<string, string>;
}

/**
 * Creates a channel. Returns an opaque native handle.
 * Throws synchronously on an empty target or invalid credentials.
 */
export const grpcChannelCreate: (target: string, options?: NativeChannelOptions) => number;

/**
 * Connectivity state: 0=IDLE 1=CONNECTING 2=READY 3=TRANSIENT_FAILURE 4=SHUTDOWN.
 * An unknown handle yields 4 (SHUTDOWN).
 */
export const grpcChannelGetState: (channelHandle: number, tryToConnect: boolean) => number;

/**
 * Watches for the connectivity state to change from lastState. Resolves with
 * the new state, or with lastState itself if timeoutMs elapsed first.
 * timeoutMs <= 0 waits forever. Rejects if the channel is already closed.
 */
export const grpcChannelWatchState: (
  channelHandle: number,
  lastState: number,
  timeoutMs: number
) => Promise<number>;

/** Closes the channel: releases the connection, pending watches resolve with 4. */
export const grpcChannelDestroy: (channelHandle: number) => void;

/**
 * Creates a call and immediately starts the initial-metadata batch.
 * timeoutMs <= 0 means no deadline. Metadata values may be strings or arrays
 * of strings; values for `-bin` keys must be base64-encoded. Returns an
 * opaque native call handle. Throws synchronously on invalid arguments.
 */
export const grpcCallCreate: (
  channelHandle: number,
  method: string,
  timeoutMs: number,
  metadata?: Record<string, string | string[]>,
  waitForReady?: boolean,
  host?: string
) => number;

/** Waits for response headers. Resolves with a metadata object. Call once. */
export const grpcCallRecvHeaders: (callHandle: number) => Promise<Record<string, string>>;

/**
 * Sends one message. Resolves when flushed to the transport.
 * `data` must be a JS Uint8Array; an @ohos.buffer.Buffer is rejected (the TS
 * facade converts it, see native-call.ts).
 */
export const grpcCallSend: (callHandle: number, data: Uint8Array) => Promise<void>;

/** Half-closes the send side (END_STREAM). */
export const grpcCallHalfClose: (callHandle: number) => Promise<void>;

/** Receives one message. Resolves with null when the server closed its side. */
export const grpcCallRecv: (callHandle: number) => Promise<ArrayBuffer | null>;

/**
 * Waits for the final status and releases the call handle.
 * Always resolves (errors are reported inside NativeStatus) except for an
 * invalid handle. Must be the last operation on the call.
 */
export const grpcCallFinish: (callHandle: number) => Promise<NativeStatus>;

/** Cancels the call (propagates RST_STREAM to the server). Non-blocking. */
export const grpcCallCancel: (callHandle: number, code?: number, details?: string) => void;

/** Releases the call handle without waiting for the status (after cancel). */
export const grpcCallDestroy: (callHandle: number) => void;
