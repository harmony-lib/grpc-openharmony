// ===========================================================================
// libgrpc_napi.so — gRPC C core NAPI bridge (type declarations)
//
// Used by @ohos/grpc's TS facade (channel.ts / native-call.ts). Applications
// should use the `grpc` namespace exported from '@ohos/grpc' instead.
//
// Concurrency model: every function is non-blocking on the JS thread. Call
// operations return a Promise that is settled when the gRPC completion thread
// reports the batch result. Handles are opaque numbers (never 0); a call
// handle is released by grpcCallFinish and a channel handle by
// grpcChannelDestroy.
// ===========================================================================

/**
 * Metadata as two parallel arrays: one element per entry, so repeated keys
 * are preserved. Values for keys ending in `-bin` are raw bytes (Uint8Array),
 * all other values are strings.
 */
export interface NativeMetadata {
  keys: string[];
  values: Array<string | Uint8Array>;
}

/** Auth context properties of a call (same shape as NativeMetadata, text only). */
export interface NativeAuthContext {
  keys: string[];
  values: string[];
}

/**
 * Options accepted by grpcChannelCreate. Channel options are passed through
 * by name: `argKeys[i]` must start with `grpc.` and `argValues[i]` is a
 * string or an integer, forwarded to the C core which validates the names.
 * All fields optional.
 */
export interface NativeChannelOptions {
  secure?: boolean;
  pemRootCerts?: string;
  pemPrivateKey?: string;
  pemCertChain?: string;
  argKeys?: string[];
  argValues?: Array<number | string>;
}

/** Final status of a call, returned by grpcCallFinish. */
export interface NativeStatus {
  code: number;
  details: string;
  metadata: NativeMetadata;
  /** Auth context properties, or null when the call has none. */
  authContext: NativeAuthContext | null;
}

/**
 * Creates a channel. Returns an opaque native handle.
 * Throws synchronously on an empty target, invalid credentials or options.
 */
export const grpcChannelCreate: (target: string, options?: NativeChannelOptions) => number;

/**
 * Connectivity state: 0=IDLE 1=CONNECTING 2=READY 3=TRANSIENT_FAILURE 4=SHUTDOWN.
 * An unknown handle yields 4 (SHUTDOWN).
 */
export const grpcChannelGetState: (channelHandle: number, tryToConnect: boolean) => number;

/**
 * Watches for the connectivity state to change from lastState. Resolves with
 * the new state, or with lastState itself if timeoutMs (> 0) elapsed first.
 * timeoutMs <= 0 waits forever. Rejects if the channel has been closed.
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
 * timeoutMs <= 0 means no deadline. `initialFlags` is a GRPC_INITIAL_METADATA_*
 * bit mask for that batch (0x20 | 0x80: wait for ready). Throws synchronously
 * on invalid arguments (including a metadata value that is neither a string
 * nor a Uint8Array, or an out-of-range `initialFlags`).
 * Returns an opaque native call handle.
 */
export const grpcCallCreate: (
  channelHandle: number,
  method: string,
  timeoutMs: number,
  metadataKeys: string[],
  metadataValues: Array<string | Uint8Array>,
  host?: string,
  initialFlags?: number
) => number;

/** Waits for response headers. Resolves with the header metadata. Call once. */
export const grpcCallRecvHeaders: (callHandle: number) => Promise<NativeMetadata>;

/**
 * Sends one message (the bytes are copied before returning). Resolves when
 * flushed to the transport. `data` must be a JS Uint8Array; an
 * @ohos.buffer.Buffer is rejected (the TS facade converts it, see
 * native-call.ts). With `closeAfter` the half-close travels in the same batch.
 */
export const grpcCallSend: (
  callHandle: number,
  data: Uint8Array,
  closeAfter?: boolean
) => Promise<void>;

/** Half-closes the send side (END_STREAM). */
export const grpcCallHalfClose: (callHandle: number) => Promise<void>;

/** Receives one message. Resolves with its bytes, or null when the server closed its side. */
export const grpcCallRecv: (callHandle: number) => Promise<Uint8Array | null>;

/**
 * Waits for the final status. Always resolves (transport failures are
 * reported inside NativeStatus) except for an invalid handle. This must be
 * the last operation issued on the call: the handle is released once the
 * status has been delivered. The final status carries the auth context.
 */
export const grpcCallFinish: (callHandle: number) => Promise<NativeStatus>;

/**
 * Current auth context properties of the call, or null if the call is not
 * bound to a transport yet (or has none). Valid until grpcCallFinish settles.
 */
export const grpcCallGetAuthContext: (callHandle: number) => NativeAuthContext | null;

/** Cancels the call (propagates RST_STREAM to the server). Non-blocking. */
export const grpcCallCancel: (callHandle: number, code?: number, details?: string) => void;
