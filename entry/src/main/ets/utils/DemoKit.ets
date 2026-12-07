/**
 * DemoKit — 功能测试页公共工具。
 *
 *  - 服务器地址 / 传输方式（TCP 明文 | SSL/TLS）保存在 AppStorage，由各测试页导航栏的「设置」弹窗配置；
 *  - createClient() 按 grpc-node 风格创建生成的 CalculationServiceClient；
 *  - LogBuffer 为各页面提供带时间戳、自动截断的日志文本。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { GrpcTls } from './GrpcTls';
import { resourceManager } from '@kit.LocalizationKit';
import hilog from '@ohos.hilog';

export const DEFAULT_SERVER_ADDR: string = '192.168.137.1:8088';

const STATUS_NAMES: string[] = [
  'OK', 'CANCELLED', 'UNKNOWN', 'INVALID_ARGUMENT', 'DEADLINE_EXCEEDED',
  'NOT_FOUND', 'ALREADY_EXISTS', 'PERMISSION_DENIED', 'RESOURCE_EXHAUSTED',
  'FAILED_PRECONDITION', 'ABORTED', 'OUT_OF_RANGE', 'UNIMPLEMENTED',
  'INTERNAL', 'UNAVAILABLE', 'DATA_LOSS', 'UNAUTHENTICATED'
];

export class DemoKit {
  static serverAddr(): string {
    const v = AppStorage.get<string>('serverAddr');
    return v === undefined || v.trim() === '' ? DEFAULT_SERVER_ADDR : v.trim();
  }

  static useTls(): boolean {
    return AppStorage.get<boolean>('useTls') ?? false;
  }

  static transport(): string {
    return DemoKit.useTls() ? 'SSL/TLS' : 'TCP 明文';
  }

  /** grpc-node 风格：new XxxClient(address, credentials, options?)，按当前设置创建。 */
  static createClient(rm: resourceManager.ResourceManager,
                      addr: string = DemoKit.serverAddr()): calculation.CalculationServiceClient {
    return DemoKit.createClientWith(rm, DemoKit.useTls(), addr);
  }

  /**
   * 显式指定传输方式（供 TLS/通道测试页绕过首页设置）。
   * useTls 时会补充 grpc.ssl_target_name_override（见 GrpcTls）。
   */
  static createClientWith(rm: resourceManager.ResourceManager, useTls: boolean, addr: string): calculation.CalculationServiceClient {
    if (useTls) {
      // 自签服务端：服务端证书 PEM 作为根证书 + 主机名覆盖（见 GrpcTls）
      const tlsOptions: Partial<grpc.ChannelOptions> = {
        'grpc.ssl_target_name_override': GrpcTls.TARGET_NAME_OVERRIDE
      };
      return new calculation.CalculationServiceClient(addr, GrpcTls.createSsl(rm), tlsOptions);
    }
    return new calculation.CalculationServiceClient(addr, grpc.credentials.createInsecure());
  }

  /** 把地址的端口替换掉（如用于构造“连接被拒绝”的地址）。 */
  static withPort(addr: string, port: number): string {
    const idx = addr.lastIndexOf(':');
    return idx > 0 ? `${addr.substring(0, idx)}:${port}` : `${addr}:${port}`;
  }

  static stateName(state: grpc.connectivityState): string {
    const names: string[] = ['IDLE', 'CONNECTING', 'READY', 'TRANSIENT_FAILURE', 'SHUTDOWN'];
    return state >= 0 && state < names.length ? names[state] : `STATE_${state}`;
  }

  static statusName(code: number): string {
    return code >= 0 && code < STATUS_NAMES.length ? STATUS_NAMES[code] : `STATUS_${code}`;
  }

  static errText(err: grpc.ServiceError): string {
    return `${DemoKit.statusName(err.code)}(${err.code}) ${err.details}`;
  }
}

export class LogBuffer {
  private static readonly MAX_LINES: number = 200;
  private lines: string[] = [];

  /** 追加一行并返回当前完整日志文本。 */
  push(line: string): string {
    const ts = new Date().toTimeString().substring(0, 8);
    this.lines.push(`[${ts}] ${line}`);
    if (this.lines.length > LogBuffer.MAX_LINES) {
      this.lines.splice(0, this.lines.length - LogBuffer.MAX_LINES);
    }
    hilog.info(0x0001, 'GrpcDemo', '%{public}s', line);
    return this.lines.join('\n');
  }

  clear(): string {
    this.lines = [];
    return '';
  }
}
