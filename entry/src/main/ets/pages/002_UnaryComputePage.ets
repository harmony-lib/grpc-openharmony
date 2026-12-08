/**
 * 002 一元计算：Add / Subtract / Multiply / Divide 四个一元 RPC，
 * 并演示自定义请求 metadata、读取响应 metadata（服务端头部）。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct UnaryComputePage {
  @State logText: string = '';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.client = this.createClient();
    return this.client;
  }

  private done(): void {
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.client?.close();
    this.client = null;
  }

  /**
   * 创建 gRPC 客户端，grpc-node 风格：new XxxClient(address, credentials, options?)。
   *  - address：服务器地址（host:port），来自导航栏「设置」弹窗，保存在 AppStorage；
   *  - credentials：TCP 明文用 createInsecure()；SSL/TLS 用 createSsl(rootCerts)。
   */
  private createClient(addr?: string): calculation.CalculationServiceClient {
    this.busy = true;
    const address: string = addr ?? (AppStorage.get<string>('serverAddr') || DEFAULT_SERVER_ADDR);
    const useTls: boolean = AppStorage.get<boolean>('useTls') ?? false;
    if (useTls) {
      // SSL/TLS：演示服务端（go run . -tls）使用自签名证书，@ohos/grpc 会校验证书与主机名，因此需要：
      // 1. 把服务端证书 PEM 作为根证书传给 createSsl（rawfile/grpc_server_cert.pem，即 grpc-server/certs/server.crt）
      const certBytes: Uint8Array = getContext(this).resourceManager.getRawFileContentSync('grpc_server_cert.pem');
      const rootCerts: buffer.Buffer = buffer.from(certBytes.buffer as ArrayBuffer);
      // 2. 证书 SAN 中没有服务器 IP 时，用 grpc.ssl_target_name_override 指定校验所用的主机名（证书 SAN 含 localhost）
      const tlsOptions: grpc.ClientOptions = { 'grpc.ssl_target_name_override': 'localhost' };
      this.client = new calculation.CalculationServiceClient(address, grpc.credentials.createSsl(rootCerts), tlsOptions);
    } else {
      // TCP 明文（h2c）：createInsecure()
      this.client = new calculation.CalculationServiceClient(address, grpc.credentials.createInsecure());
    }
    return this.client;
  }

  private report(label: string, err: grpc.ServiceError | null, ok: boolean, text: string): void {
    if (err) {
      this.log(`  ✗ ${label}: ${err.message}`);
    } else {
      this.log(`  ${ok ? '✓' : '!'} ${label}: ${text}`);
    }
  }

  // 带 metadata 的一元调用：请求头 x-request-id，响应头 x-server-mode / x-request-id
  private runAdd(c: calculation.CalculationServiceClient, cb: () => void): void {
    const md = new grpc.Metadata();
    md.set('x-request-id', `req-${Date.now()}`);
    const call = c.Add(new calculation.AddRequest({ num1: 10, num2: 32 }), md,
      (err: grpc.ServiceError | null, resp?: calculation.AddResponse) => {
        this.report('Add(10, 32)', err, true, `${resp?.expression ?? ''}`);
        cb();
      });
    call.on('metadata', (m: grpc.Metadata) => {
      const mode = (m.get('x-server-mode') ?? []).join(',');
      const id = (m.get('x-request-id') ?? []).join(',');
      this.log(`  响应 metadata: x-server-mode=${mode} x-request-id=${id}`);
    });
  }

  private runAll(): void {
    const c = this.start();
    const transport: string = AppStorage.get<boolean>('useTls') === true ? 'SSL/TLS' : 'TCP 明文';
    this.log(`串行执行四个一元 RPC [${transport}]`);
    this.runAdd(c, () => {
      c.Subtract(new calculation.SubtractRequest({ num1: 42, num2: 7 }),
        (err: grpc.ServiceError | null, resp?: calculation.SubtractResponse) => {
          this.report('Subtract(42, 7)', err, true, `${resp?.expression ?? ''}`);
          c.Multiply(new calculation.MultiplyRequest({ num1: 6, num2: 7 }),
            (err2: grpc.ServiceError | null, resp2?: calculation.MultiplyResponse) => {
              this.report('Multiply(6, 7)', err2, true, `${resp2?.expression ?? ''}`);
              c.Divide(new calculation.DivideRequest({ num1: 10, num2: 4 }),
                (err3: grpc.ServiceError | null, resp3?: calculation.DivideResponse) => {
                  this.report('Divide(10, 4)', err3, true, `${resp3?.expression ?? ''}`);
                  c.Divide(new calculation.DivideRequest({ num1: 1, num2: 0 }),
                    (err4: grpc.ServiceError | null, resp4?: calculation.DivideResponse) => {
                      // 除零由业务语义表达（divided_by_zero=true），RPC 状态仍为 OK
                      this.report('Divide(1, 0)', err4, resp4?.divided_by_zero !== true,
                        `${resp4?.expression ?? ''} divided_by_zero=${resp4?.divided_by_zero}`);
                      this.done();
                    });
                });
            });
        });
    });
  }

  private actions(): DemoAction[] {
    return [
      { title: 'Add（带 metadata）', subtitle: '请求头 x-request-id，读取响应头 x-server-mode',
        symbol: $r('sys.symbol.paperplane_fill'), tint: Theme.blue, run: () => {
          const c = this.start();
          this.runAdd(c, () => {
            this.done();
          });
        } },
      { title: '四个一元 RPC 串行执行', subtitle: 'Add → Subtract → Multiply → Divide(10, 4) → Divide(1, 0)',
        symbol: $r('sys.symbol.list_bullet'), tint: Theme.green, run: () => {
          this.runAll();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '一元计算与 Metadata',
        subtitle: '002 · Unary RPC & Metadata',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '一元计算与 Metadata',
          desc: 'Add / Subtract / Multiply / Divide 四个一元 RPC，演示自定义请求 metadata 与读取响应 metadata（服务端头部）。'
        })
        DemoActionGroup({ header: '调用测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
