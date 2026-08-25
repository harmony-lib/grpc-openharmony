// ===========================================================================
// Native gRPC module type declarations
// ===========================================================================

// ── Legacy unary (backward compat) ────────────────────────────────────────

/**
 * Make a blocking-free async unary gRPC call using raw protobuf bytes.
 *
 * @param address  Server address, e.g. "192.168.1.100:8088"
 * @param method   Full gRPC method path, e.g. "/calculation.CalculationService/Add"
 * @param requestBytes  Serialized protobuf request (Uint8Array)
 * @param timeoutMs     Call timeout in milliseconds (default 10000)
 * @returns Promise that resolves with the raw serialized protobuf response bytes
 */
export const grpcUnaryCall: (
  address: string,
  method: string,
  requestBytes: Uint8Array,
  timeoutMs: number
) => Promise<Uint8Array>;

// ── Channel ───────────────────────────────────────────────────────────────

/**
 * Create a gRPC channel to the given target.
 * @returns Native channel handle (number)
 */
export const channelCreate: (
  target: string,
  credsHandle: number,
  options?: object
) => number;

/**
 * Get the current connectivity state of a channel.
 */
export const channelGetState: (
  channelHandle: number,
  tryToConnect: boolean
) => number;

/**
 * Wait for channel state to change.
 */
export const channelWaitForStateChange: (
  channelHandle: number,
  lastState: number,
  timeoutMs: number
) => number;

/**
 * Destroy a channel and release native resources.
 */
export const channelDestroy: (channelHandle: number) => void;

// ── Client ────────────────────────────────────────────────────────────────

/**
 * Create a gRPC client.
 * @returns Native client handle (number)
 */
export const clientCreate: (
  target: string,
  options?: object
) => number;

/**
 * Make an async unary call via a client handle.
 * @returns Promise<Uint8Array>
 */
export const clientUnaryCall: (
  clientHandle: number,
  method: string,
  requestBytes: Uint8Array,
  options?: object
) => Promise<Uint8Array>;

/**
 * Create a streaming call via a client handle.
 * @returns Native stream handle (number)
 */
export const clientCreateStream: (
  clientHandle: number,
  method: string,
  options?: object
) => number;

/**
 * Shutdown a client and release resources.
 */
export const clientShutdown: (clientHandle: number) => void;

// ── Call / Stream ─────────────────────────────────────────────────────────

/**
 * Send a message on a stream.
 * @returns true on success
 */
export const callSendMessage: (
  streamHandle: number,
  data: Uint8Array
) => boolean;

/**
 * Receive a message from a stream (async).
 * @returns Promise<Uint8Array | null> (null = EOF)
 */
export const callRecvMessage: (
  streamHandle: number
) => Promise<Uint8Array | null>;

/**
 * Half-close: signal no more messages from client.
 * @returns true on success
 */
export const callSendClose: (streamHandle: number) => boolean;

/**
 * Finish a stream and receive trailing metadata + status.
 * @returns { code: number, details: string, trailingMetadata: Record<string, string> }
 */
export const callFinish: (
  streamHandle: number
) => { code: number; details: string; trailingMetadata: Record<string, string> };

// ── Metadata ──────────────────────────────────────────────────────────────

/**
 * Create a new metadata handle.
 * @returns Native metadata handle (number)
 */
export const metadataCreate: () => number;

/**
 * Add a key-value pair to metadata.
 */
export const metadataAdd: (
  handle: number,
  key: string,
  value: string
) => void;

/**
 * Get the first value for a key.
 */
export const metadataGet: (handle: number, key: string) => string;

/**
 * Get all values for a key.
 */
export const metadataGetAll: (handle: number, key: string) => string[];

/**
 * Remove all values for a key.
 */
export const metadataRemove: (handle: number, key: string) => void;

/**
 * Convert metadata to a plain JS object.
 */
export const metadataToMap: (handle: number) => Record<string, string>;

// ── Credentials ───────────────────────────────────────────────────────────

/**
 * Create insecure credentials handle.
 * @returns 0 (sentinel)
 */
export const credsInsecure: () => number;

/**
 * Create SSL credentials handle.
 * @returns 1 (sentinel)
 */
export const credsSsl: () => number;

// ── Interceptor ───────────────────────────────────────────────────────────

/**
 * Create an interceptor handle.
 * @returns Native interceptor handle (number)
 */
export const interceptorCreate: (options?: object) => number;