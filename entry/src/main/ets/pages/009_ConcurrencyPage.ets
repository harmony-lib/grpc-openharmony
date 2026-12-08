/**
 * 009 并发调用：同一 channel 上并发一元 / 服务端流 / 双向流，
 * 验证多路复用与完成线程模型（无 libuv 线程占用）。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct ConcurrencyPage {
  @State logText: string = '';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private calls: grpc.Call[] = [];

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.client = this.createClient();
    this.calls = [];
    return this.client;
  }

  private done(): void {
    this.calls = [];
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.calls.forEach((c) => {
      c.cancel();
    });
    this.done();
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

  // 1. 10 个一元调用并发
  private runUnaryBurst(): void {
    const c = this.start();
    const total = 10;
    let ok = 0;
    let fail = 0;
    const t0 = Date.now();
    this.log(`【一元 ×${total}】同一 channel 并发`);
    for (let i = 0; i < total; i++) {
      c.Add(new calculation.AddRequest({ num1: i, num2: i }),
        (err: grpc.ServiceError | null, resp?: calculation.AddResponse) => {
          if (err) {
            fail++;
            this.log(`  ✗ #${i}: ${err.message}`);
          } else {
            ok++;
            if (i < 3 || i === total - 1) {
              this.log(`  ✓ #${i}: ${resp!.expression} = ${resp!.result}`);
            }
          }
          if (ok + fail === total) {
            this.log(`  完成：成功 ${ok} 失败 ${fail}，总耗时 ${Date.now() - t0} ms`);
            this.done();
          }
        });
    }
  }

  // 2. 6 个服务端流并发（每个 10 条、间隔 100ms）
  private runStreamBurst(): void {
    const c = this.start();
    const total = 6;
    let finished = 0;
    let msgs = 0;
    const t0 = Date.now();
    this.log(`【服务端流 ×${total}】Fibonacci(10) 并发`);
    for (let i = 0; i < total; i++) {
      const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 10 }));
      this.calls.push(call);
      let n = 0;
      call.on('data', () => {
        n++;
        msgs++;
      });
      call.on('error', (err: grpc.ServiceError) => {
        finished++;
        this.log(`  ✗ 流 #${i}: ${err.message}`);
      });
      call.on('end', () => {
        finished++;
        this.log(`  ✓ 流 #${i} 收到 ${n} 条`);
        if (finished === total) {
          this.log(`  完成：共 ${msgs} 条，总耗时 ${Date.now() - t0} ms`);
          this.done();
        }
      });
    }
  }

  // 3. 4 个双向流并发 ping-pong
  private runDuplexBurst(): void {
    const c = this.start();
    const total = 4;
    const rounds = 5;
    let finished = 0;
    const t0 = Date.now();
    this.log(`【双向流 ×${total}】每流 ${rounds} 次 ping-pong`);
    for (let i = 0; i < total; i++) {
      const call = c.RealtimeCalculate();
      this.calls.push(call);
      let next = 0;
      call.on('data', () => {
        next++;
        if (next < rounds) {
          call.write(new calculation.CalculateRequest({ expression: `${i} + ${next}`, request_id: `s${i}` }));
        } else {
          call.end();
        }
      });
      call.on('error', (err: grpc.ServiceError) => {
        finished++;
        this.log(`  ✗ 流 #${i}: ${err.message}`);
      });
      call.on('end', () => {
        finished++;
        this.log(`  ✓ 流 #${i} 完成 ${next} 次往返`);
        if (finished === total) {
          this.log(`  完成：总耗时 ${Date.now() - t0} ms`);
          this.done();
        }
      });
      call.write(new calculation.CalculateRequest({ expression: `${i} + 0`, request_id: `s${i}` }));
    }
  }

  // 4. 混合并发
  private runMixed(): void {
    const c = this.start();
    const t0 = Date.now();
    let remaining = 3;
    const one = (): void => {
      remaining--;
      if (remaining === 0) {
        this.log(`  完成：总耗时 ${Date.now() - t0} ms`);
        this.done();
      }
    };
    this.log('【混合】一元 + 服务端流 + 双向流 同时进行');
    c.Add(new calculation.AddRequest({ num1: 1, num2: 1 }), (err: grpc.ServiceError | null) => {
      this.log(`  一元: ${err ? '✗ ' + err.message : '✓ OK'}`);
      one();
    });
    const s = c.Fibonacci(new calculation.FibonacciRequest({ count: 5 }));
    this.calls.push(s);
    let sn = 0;
    s.on('data', () => {
      sn++;
    });
    s.on('error', (err: grpc.ServiceError) => {
      this.log(`  服务端流: ✗ ${err.message}`);
      one();
    });
    s.on('end', () => {
      this.log(`  服务端流: ✓ ${sn} 条`);
      one();
    });
    const d = c.RealtimeCalculate();
    this.calls.push(d);
    d.on('data', () => {
      d.end();
    });
    d.on('error', (err: grpc.ServiceError) => {
      this.log(`  双向流: ✗ ${err.message}`);
      one();
    });
    d.on('end', () => {
      this.log('  双向流: ✓ 1 条');
      one();
    });
    d.write(new calculation.CalculateRequest({ expression: '2 * 3', request_id: 'm' }));
  }

  private actions(): DemoAction[] {
    return [
      { title: '一元 ×10', subtitle: '同一 channel 上并发 10 个 Add 调用',
        symbol: $r('sys.symbol.bolt_fill'), tint: Theme.blue, run: () => {
          this.runUnaryBurst();
        } },
      { title: '服务端流 ×6', subtitle: '6 个 Fibonacci(10) 并发接收',
        symbol: $r('sys.symbol.arrow_down_circle'), tint: Theme.teal, run: () => {
          this.runStreamBurst();
        } },
      { title: '双向流 ×4', subtitle: '每个流 5 次 ping-pong',
        symbol: $r('sys.symbol.arrow_2_circlepath'), tint: Theme.purple, run: () => {
          this.runDuplexBurst();
        } },
      { title: '混合并发', subtitle: '一元 + 服务端流 + 双向流同时进行',
        symbol: $r('sys.symbol.link'), tint: Theme.orange, run: () => {
          this.runMixed();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '并发调用',
        subtitle: '009 · Concurrency',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '并发调用',
          desc: '在同一 channel 上并发执行一元、服务端流与双向流调用，验证多路复用。'
        })
        DemoActionGroup({ header: '并发测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
