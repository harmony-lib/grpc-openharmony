import { Message, Method, rpc } from '@ohos/protobufjs';

import { grpcUnaryCall } from 'liblibrary.so';

// ── Legacy helper (backward compat) ───────────────────────────────────────

export function buildRpcImpl(address: string, serviceName: string, packageName?: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (method: (Method|rpc.ServiceMethod<Message<{}>, Message<{}>>), requestData: Uint8Array,
    callback: (error: (Error|null), response?: (Uint8Array|null)) => void): void => {
    const fullPath = packageName ? `${packageName}.${serviceName}` : serviceName;
    const methodPath = `/${fullPath}/${method.name}`;
    (grpcUnaryCall(address, methodPath, requestData, 10000) as Promise<Uint8Array>)
      .then((responseBytes: Uint8Array) => {
        callback(null, responseBytes);
      })
      .catch((err: Error) => {
        callback(err);
      });
  };
}

export { grpcUnaryCall } from 'liblibrary.so';

// ── Full gRPC framework ───────────────────────────────────────────────────

export {
  // Core types
  GrpcStatus,
  GrpcStatusCode,
  GrpcMetadata,
  ChannelCredentials,
  CallCredentials,
  GrpcInterceptor,
  LoggingInterceptor,
  MetadataInterceptor,
  // Channel
  GrpcChannel,
  ChannelState,
  // Call & Stream
  GrpcCall,
  GrpcStream,
  StreamEventType,
  // Client
  GrpcClient,
} from './src/main/ets/grpc/index';