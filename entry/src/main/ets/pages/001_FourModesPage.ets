/**
 * 001 四种通信模式：一元 / 服务端流 / 客户端流 / 双向流，各用生成的
 * CalculationServiceClient 验证一次完整调用（grpc-node 调用风格）。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct FourModesPage {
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

  // ── 1. 一元 ─────────────────────────────────────────────────────────────

  private runUnary(): void {
    const c = this.start();
    this.log('【一元】Add(10, 32)');
    const t0 = Date.now();
    c.Add(new calculation.AddRequest({ num1: 10, num2: 32 }),
      (err: grpc.ServiceError | null, resp?: calculation.AddResponse) => {
        if (err) {
          this.log(`  ✗ ${err.message}`);
        } else {
          this.log(`  ✓ ${resp!.expression}  耗时 ${Date.now() - t0} ms`);
        }
        this.done();
      });
  }

  // ── 2. 服务端流 ─────────────────────────────────────────────────────────

  private runServerStream(): void {
    const c = this.start();
    this.log('【服务端流】Fibonacci(count=10)');
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 10 }));
    let n = 0;
    call.on('data', (msg: calculation.NumberResponse) => {
      n++;
      if (n <= 3 || n === 10) {
        this.log(`  data #${n}: fib[${msg.index}] = ${msg.value}`);
      } else if (n === 4) {
        this.log('  data ...');
      }
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  ✗ ${err.message}`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  ✓ end，共收到 ${n} 条`);
      this.done();
    });
  }

  // ── 3. 客户端流 ─────────────────────────────────────────────────────────

  private runClientStream(): void {
    const c = this.start();
    this.log('【客户端流】Sum(1..5) → end()');
    const call = c.Sum((err: grpc.ServiceError | null, resp?: calculation.SumResponse) => {
      if (err) {
        this.log(`  ✗ ${err.message}`);
      } else {
        this.log(`  ✓ 回调结果: total=${resp!.total} count=${resp!.count} average=${resp!.average}`);
      }
      this.done();
    });
    for (let i = 1; i <= 5; i++) {
      call.write(new calculation.NumberRequest({ value: i }));
    }
    call.end();
  }

  // ── 4. 双向流 ───────────────────────────────────────────────────────────

  private runDuplex(): void {
    const c = this.start();
    this.log('【双向流】RealtimeCalculate：边发边收');
    const call = c.RealtimeCalculate();
    let n = 0;
    call.on('data', (msg: calculation.CalculateResponse) => {
      n++;
      this.log(`  data: ${msg.parsed_expression} = ${msg.result}  (id=${msg.request_id})`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  ✗ ${err.message}`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  ✓ end，共收到 ${n} 条响应`);
      this.done();
    });
    call.write(new calculation.CalculateRequest({ expression: '3 + 5', request_id: 'r1' }));
    call.write(new calculation.CalculateRequest({ expression: '12.5 * 2', request_id: 'r2' }));
    call.write(new calculation.CalculateRequest({ expression: '2 ^ 8', request_id: 'r3' }));
    call.end();
  }

  private actions(): DemoAction[] {
    return [
      { title: '一元调用', subtitle: 'Add(10, 32)：请求 → 单条响应（回调）', symbol: $r('sys.symbol.play_fill'),
        tint: Theme.blue, run: () => {
          this.runUnary();
        } },
      { title: '服务端流', subtitle: 'Fibonacci(count=10)：一条请求 → 多条响应', symbol: $r('sys.symbol.arrow_down_circle'),
        tint: Theme.teal, run: () => {
          this.runServerStream();
        } },
      { title: '客户端流', subtitle: 'Sum(1..5)：多条请求 → 单条响应', symbol: $r('sys.symbol.arrow_up_circle'),
        tint: Theme.orange, run: () => {
          this.runClientStream();
        } },
      { title: '双向流', subtitle: 'RealtimeCalculate：边发边收', symbol: $r('sys.symbol.arrow_2_circlepath'),
        tint: Theme.purple, run: () => {
          this.runDuplex();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '四种通信模式',
        subtitle: '001 · Unary / Server / Client / Bidi Streaming',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '四种通信模式',
          desc: '一元、服务端流、客户端流、双向流各执行一次完整调用，均通过生成的 CalculationServiceClient 发起。'
        })
        DemoActionGroup({ header: '调用测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
