/**
 * 007 超时与取消：deadline（DEADLINE_EXCEEDED）、客户端 cancel（CANCELLED）、
 * 服务不可达时的 UNAVAILABLE。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct DeadlineCancelPage {
  @State logText: string = '';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;

  private log(line: string): void {
    this.logText = this.buf.push(line);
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

  private done(): void {
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.client?.close();
    this.client = null;
  }

  // 1. deadline：服务端每 100ms 一条，count=50 需 5s；1s 截止
  private runDeadline(): void {
    const c = this.createClient();
    const t0 = Date.now();
    let n = 0;
    this.log('【Fibonacci(50)】deadline = 当前时间 + 1000ms');
    const opts: grpc.CallOptions = { deadline: Date.now() + 1000 };
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 50 }), opts);
    call.on('data', () => {
      n++;
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}，已收到 ${n} 条，耗时 ${Date.now() - t0} ms`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（共 ${n} 条）`);
      this.done();
    });
  }

  // 2. 客户端取消
  private runCancel(): void {
    const c = this.createClient();
    const t0 = Date.now();
    let n = 0;
    this.log('【Fibonacci(50)】1200ms 后 cancel()');
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 50 }));
    call.on('data', () => {
      n++;
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}，已收到 ${n} 条，耗时 ${Date.now() - t0} ms`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（共 ${n} 条）`);
      this.done();
    });
    setTimeout(() => {
      call.cancel();
    }, 1200);
  }

  // 3. 一元调用立即取消
  private runUnaryCancel(): void {
    const c = this.createClient();
    this.log('【Add】发出后立即 cancel()');
    const call = c.Add(new calculation.AddRequest({ num1: 1, num2: 2 }),
      (err: grpc.ServiceError | null) => {
        this.log(`  回调: ${err!.message}`);
        this.done();
      });
    call.cancel();
  }

  // 4. 服务不可达：端口未监听时快速失败 UNAVAILABLE（不等待通道就绪）
  private runUnavailable(): void {
    // 把服务器地址的端口改成 1（通常没有服务监听），模拟服务不可达
    const serverAddr: string = AppStorage.get<string>('serverAddr') || DEFAULT_SERVER_ADDR;
    const addr = `${serverAddr.substring(0, serverAddr.lastIndexOf(':'))}:1`;
    const c = this.createClient(addr);
    const t0 = Date.now();
    this.log(`【Add】${addr}（端口未监听）`);
    c.Add(new calculation.AddRequest({ num1: 1, num2: 2 }),
      (err: grpc.ServiceError | null) => {
        this.log(`  回调: ${err!.message}，耗时 ${Date.now() - t0} ms`);
        this.done();
      });
  }

  private actions(): DemoAction[] {
    return [
      { title: 'deadline 超时', subtitle: 'Fibonacci(50)，deadline = 1000ms → DEADLINE_EXCEEDED',
        symbol: $r('sys.symbol.clock'), tint: Theme.orange, run: () => {
          this.runDeadline();
        } },
      { title: '客户端 cancel()', subtitle: 'Fibonacci(50)，1200ms 后取消 → CANCELLED',
        symbol: $r('sys.symbol.xmark_circle'), tint: Theme.red, run: () => {
          this.runCancel();
        } },
      { title: '一元调用立即取消', subtitle: 'Add 发出后立即 cancel()',
        symbol: $r('sys.symbol.bolt_fill'), tint: Theme.purple, run: () => {
          this.runUnaryCancel();
        } },
      { title: '服务不可达', subtitle: '端口未监听 → 快速失败 UNAVAILABLE',
        symbol: $r('sys.symbol.timer'), tint: Theme.blue, run: () => {
          this.runUnavailable();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '超时与取消',
        subtitle: '007 · Deadline & Cancellation',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '超时与取消',
          desc: 'deadline 到期返回 DEADLINE_EXCEEDED，cancel() 返回 CANCELLED；服务不可达返回 UNAVAILABLE。'
        })
        DemoActionGroup({ header: '调用测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
