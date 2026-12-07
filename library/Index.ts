// ── @ohos/grpc: gRPC client with a @grpc/grpc-js compatible API ────────────
// Recommended usage: `import { grpc } from '@ohos/grpc'`, then
// `new XxxClient(address, grpc.credentials.createInsecure() | createSsl(...))`.
// Message code and service clients are generated at build time by
// @hadss/turbo-trans-protobuf (+ gRPC plugin); the generated clients import
// `grpc.makeGenericClientConstructor` / `ServiceDefinition` from this package.
import * as grpc from './src/main/ts';

export { grpc };
export * from './src/main/ts';
