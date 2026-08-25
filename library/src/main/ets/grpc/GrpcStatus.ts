/**
 * GrpcStatus – gRPC 状态码枚举，与 gRPC 规范一一对应
 *
 * 每个状态码表示一种特定的调用结果：
 * - OK: 成功
 * - CANCELLED: 被客户端取消
 * - UNKNOWN: 未知错误
 * - INVALID_ARGUMENT: 参数无效
 * - DEADLINE_EXCEEDED: 超时
 * - NOT_FOUND: 资源未找到
 * - UNAVAILABLE: 服务不可用
 * - UNAUTHENTICATED: 认证失败
 * 等等。
 */
export enum GrpcStatusCode {
  OK = 0,
  CANCELLED = 1,
  UNKNOWN = 2,
  INVALID_ARGUMENT = 3,
  DEADLINE_EXCEEDED = 4,
  NOT_FOUND = 5,
  ALREADY_EXISTS = 6,
  PERMISSION_DENIED = 7,
  RESOURCE_EXHAUSTED = 8,
  FAILED_PRECONDITION = 9,
  ABORTED = 10,
  OUT_OF_RANGE = 11,
  UNIMPLEMENTED = 12,
  INTERNAL = 13,
  UNAVAILABLE = 14,
  DATA_LOSS = 15,
  UNAUTHENTICATED = 16,
}

/**
 * GrpcStatus – lightweight status value type
 */
export class GrpcStatus {
  readonly code: GrpcStatusCode;
  readonly details: string;

  constructor(code: GrpcStatusCode = GrpcStatusCode.OK, details: string = '') {
    this.code = code;
    this.details = details;
  }

  get ok(): boolean {
    return this.code === GrpcStatusCode.OK;
  }

  static Ok(): GrpcStatus {
    return new GrpcStatus(GrpcStatusCode.OK);
  }

  toString(): string {
    return `GrpcStatus(${GrpcStatusCode[this.code]}: ${this.details})`;
  }
}
