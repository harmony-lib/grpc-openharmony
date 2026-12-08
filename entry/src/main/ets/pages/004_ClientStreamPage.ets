/**
 * 004 客户端流：write() 多条 → end() → 回调得到唯一结果；
 * write 回调、'finish' 事件、BatchCalculate、取消。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct ClientStreamPage {
  @State logText: string = '';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private pending: grpc.Call | null = null;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.client = this.createClient();
    return this.client;
  }

  private done(): void {
    this.pending = null;
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.pending?.cancel();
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

  // 1. Sum：带 write 回调 + 'finish' 事件
  private runSum(): void {
    const c = this.start();
    this.log('【Sum(1..5)】write() × 5 → end()');
    let acked = 0;
    const call = c.Sum((err: grpc.ServiceError | null, resp?: calculation.SumResponse) => {
      if (err) {
        this.log(`  ✗ ${err.message}`);
      } else {
        this.log(`  ✓ 回调: total=${resp!.total} count=${resp!.count} average=${resp!.average}`);
      }
      this.done();
    });
    this.pending = call;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('finish', () => {
      this.log(`  finish（发送端已半关闭，${acked} 条已确认）`);
    });
    for (let i = 1; i <= 5; i++) {
      call.write(new calculation.NumberRequest({ value: i }), (err?: Error) => {
        acked++;
        this.log(`  write #${i} ${err ? '失败: ' + err.message : '已发送'}`);
      });
    }
    call.end();
  }

  // 2. BatchCalculate：含一条失败项
  private runBatch(): void {
    const c = this.start();
    this.log('【BatchCalculate】4 条，其中 1 条除零');
    const call = c.BatchCalculate((err: grpc.ServiceError | null, resp?: calculation.BatchResult) => {
      if (err) {
        this.log(`  ✗ ${err.message}`);
      } else {
        this.log(`  ✓ success=${resp!.success_count} error=${resp!.error_count}`);
        resp!.items.forEach((it: calculation.BatchResultItem, i: number) => {
          this.log(`    #${i} ${it.operation}(${it.num1}, ${it.num2}) → ${it.success ? it.result : it.error_message}`);
        });
      }
      this.done();
    });
    this.pending = call;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.write(new calculation.BatchItem({ operation: 'add', num1: 1, num2: 2 }));
    call.write(new calculation.BatchItem({ operation: 'multiply', num1: 3, num2: 4 }));
    call.write(new calculation.BatchItem({ operation: 'divide', num1: 10, num2: 0 }));
    call.write(new calculation.BatchItem({ operation: 'modulo', num1: 7, num2: 2 }));
    call.end();
  }

  // 3. 不写入直接 end()：服务端返回 0 条的结果
  private runEmpty(): void {
    const c = this.start();
    this.log('【Sum】不写入直接 end()');
    const call = c.Sum((err: grpc.ServiceError | null, resp?: calculation.SumResponse) => {
      if (err) {
        this.log(`  ✗ ${err.message}`);
      } else {
        this.log(`  ✓ 回调: total=${resp!.total} count=${resp!.count} average=${resp!.average}`);
      }
      this.done();
    });
    this.pending = call;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.end();
  }

  // 4. 发送过程中取消
  private runCancel(): void {
    const c = this.start();
    this.log('【Sum】写入 2 条后 cancel()');
    const call = c.Sum((err: grpc.ServiceError | null) => {
      this.log(`  回调: ${err!.message}`);
      this.done();
    });
    this.pending = call;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.write(new calculation.NumberRequest({ value: 1 }));
    call.write(new calculation.NumberRequest({ value: 2 }));
    setTimeout(() => {
      call.cancel();
    }, 300);
  }

  private actions(): DemoAction[] {
    return [
      { title: 'Sum + write 回调', subtitle: 'write() × 5 → end()，观察 write 回调与 finish 事件',
        symbol: $r('sys.symbol.arrow_up_circle'), tint: Theme.blue, run: () => {
          this.runSum();
        } },
      { title: 'BatchCalculate', subtitle: '4 条请求，其中 1 条除零',
        symbol: $r('sys.symbol.square_fill_grid_2x2'), tint: Theme.green, run: () => {
          this.runBatch();
        } },
      { title: '空流 end()', subtitle: '不写入直接 end()，服务端返回 0 条结果',
        symbol: $r('sys.symbol.circle'), tint: Theme.orange, run: () => {
          this.runEmpty();
        } },
      { title: '发送中 cancel()', subtitle: '写入 2 条后取消，回调返回 CANCELLED',
        symbol: $r('sys.symbol.xmark_circle'), tint: Theme.red, run: () => {
          this.runCancel();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '客户端流',
        subtitle: '004 · Client Streaming',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '客户端流',
          desc: 'write() 多条消息后 end()，由回调得到唯一结果；结果只经回调返回。'
        })
        DemoActionGroup({ header: '调用测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
