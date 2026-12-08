/**
 * 003 服务端流：metadata → data × N → status(trailers) → end 的事件序列，
 * 以及 ListHistory、暂停模式 read()、中途 cancel()。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct ServerStreamPage {
  @State logText: string = '';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private pending: grpc.Call | null = null;
  private pulling: boolean = false;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.client = this.createClient();
    return this.client;
  }

  private done(): void {
    this.pulling = false;
    this.pending = null;
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.pulling = false;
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

  // 1. 完整事件序列（含 'status' 事件里的 trailer）
  private runFibonacci(): void {
    const c = this.start();
    this.log('【Fibonacci(10)】观察事件顺序');
    let n = 0;
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 10 }));
    this.pending = call;
    call.on('metadata', (md: grpc.Metadata) => {
      this.log(`  metadata: x-server-mode=${(md.get('x-server-mode') ?? []).join(',')}`);
    });
    call.on('data', (msg: calculation.NumberResponse) => {
      n++;
      if (n <= 2 || n === 10) {
        this.log(`  data #${n}: fib[${msg.index}] = ${msg.value}`);
      } else if (n === 3) {
        this.log('  data ...');
      }
    });
    call.on('status', (st: grpc.StatusObject) => {
      const trailer = st.metadata.get('x-stream-count') ?? [];
      this.log(`  status: code=${st.code}（grpc.status.OK=${grpc.status.OK}）  trailer x-stream-count=${trailer.join(',')}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（共 ${n} 条）`);
      this.done();
    });
  }

  // 2. 暂停模式：不注册 'data'，用 read() 主动拉取
  private runPaused(): void {
    const c = this.start();
    this.log('【Fibonacci(5)】暂停模式 read()');
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 5 }));
    this.pending = call;
    this.pulling = true;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('status', (st: grpc.StatusObject) => {
      this.log(`  status: code=${st.code}（grpc.status.OK=${grpc.status.OK}）`);
    });
    call.on('end', () => {
      this.log('  end');
      this.done();
    });
    const pull = (): void => {
      if (!this.pulling) {
        return;
      }
      const msg = call.read();
      if (msg === null) {
        // 暂无数据：稍后再试
        setTimeout(pull, 100);
      } else {
        this.log(`  read(): fib[${msg.index}] = ${msg.value}`);
        setTimeout(pull, 0);
      }
    };
    pull();
  }

  // 3. 中途取消
  private runCancel(): void {
    const c = this.start();
    this.log('【Fibonacci(100)】1 秒后 cancel()');
    let n = 0;
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 100 }));
    this.pending = call;
    call.on('data', () => {
      n++;
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}（已收到 ${n} 条）`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（共 ${n} 条）`);
      this.done();
    });
    setTimeout(() => {
      call.cancel();
    }, 1000);
  }

  // 4. ListHistory
  private runHistory(): void {
    const c = this.start();
    this.log('【ListHistory(limit=5)】');
    const call = c.ListHistory(new calculation.ListHistoryRequest({ limit: 5 }));
    this.pending = call;
    call.on('data', (rec: calculation.CalculationRecord) => {
      this.log(`  data: ${rec.operation}(${rec.num1}, ${rec.num2}) = ${rec.result}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('end', () => {
      this.log('  end');
      this.done();
    });
  }

  private actions(): DemoAction[] {
    return [
      { title: 'Fibonacci 事件序列', subtitle: 'metadata → data × 10 → status(trailer) → end',
        symbol: $r('sys.symbol.play_fill'), tint: Theme.blue, run: () => {
          this.runFibonacci();
        } },
      { title: '暂停模式 read()', subtitle: '不注册 data 事件，用 read() 主动拉取',
        symbol: $r('sys.symbol.arrow_clockwise'), tint: Theme.teal, run: () => {
          this.runPaused();
        } },
      { title: '中途 cancel()', subtitle: 'Fibonacci(100)，1 秒后取消',
        symbol: $r('sys.symbol.xmark_circle'), tint: Theme.red, run: () => {
          this.runCancel();
        } },
      { title: 'ListHistory', subtitle: 'limit=5，返回最近计算记录',
        symbol: $r('sys.symbol.doc_text'), tint: Theme.purple, run: () => {
          this.runHistory();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '服务端流',
        subtitle: '003 · Server Streaming',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '服务端流',
          desc: '观察 metadata → data × N → status → end 的事件顺序，并验证暂停读取与中途取消。'
        })
        DemoActionGroup({ header: '调用测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
