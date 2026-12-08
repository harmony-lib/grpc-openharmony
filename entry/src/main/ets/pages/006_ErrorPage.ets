/**
 * 006 错误与状态码：INVALID_ARGUMENT、UNIMPLEMENTED、UNAVAILABLE，
 * 以及"RPC 成功但业务失败"的区别。
 * 全部通过 turbo-trans-protobuf 生成的 calculation.CalculationServiceClient 调用。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct ErrorPage {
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

  private report(label: string, err: grpc.ServiceError | null): void {
    if (err) {
      this.log(`  ${label}: ✗ code=${err.code} ${err.message}`);
    } else {
      this.log(`  ${label}: ✓ OK`);
    }
  }

  /** 状态码 → 名称：ServiceError.code / StatusObject.code 是数字，与 grpc.status 枚举比较即可。 */
  private statusName(code: number): string {
    switch (code) {
      case grpc.status.OK:
        return 'OK';
      case grpc.status.CANCELLED:
        return 'CANCELLED';
      case grpc.status.INVALID_ARGUMENT:
        return 'INVALID_ARGUMENT';
      case grpc.status.DEADLINE_EXCEEDED:
        return 'DEADLINE_EXCEEDED';
      case grpc.status.UNIMPLEMENTED:
        return 'UNIMPLEMENTED';
      case grpc.status.UNAVAILABLE:
        return 'UNAVAILABLE';
      default:
        return `STATUS_${code}`;
    }
  }

  // 1. 参数校验失败：服务端返回 INVALID_ARGUMENT（流式，状态经 'status'/'error' 事件给出）
  private runInvalid(): void {
    const c = this.createClient();
    this.log('【Fibonacci(count=0)】服务端参数校验');
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 0 }));
    call.on('status', (st: grpc.StatusObject) => {
      // 'status' 事件：最终状态对象（code / details / metadata=trailer）
      this.log(`  status 事件: ${this.statusName(st.code)} "${st.details}"`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      // 'error' 事件：ServiceError 在 Error 的基础上附带 code / details / metadata
      this.log(`  error 事件: code=${err.code}（${this.statusName(err.code)}）details="${err.details}"`);
      this.done();
    });
    call.on('end', () => {
      this.log('  end');
      this.done();
    });
  }

  // 2. 流中途出错
  private runMidStreamError(): void {
    const c = this.createClient();
    this.log('【TransformPipeline】第 2 步 sqrt(-1)');
    const call = c.TransformPipeline();
    call.on('data', (r: calculation.TransformResult) => {
      this.log(`  data: step[${r.step_index}] → ${r.output}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('end', () => {
      this.log('  end');
      this.done();
    });
    call.write(new calculation.TransformStep({ input: 9, type: calculation.TransformType.TRANSFORM_SQRT }));
    call.write(new calculation.TransformStep({ input: -1, type: calculation.TransformType.TRANSFORM_SQRT }));
  }

  // 3. RPC 成功，但业务结果为失败（success=false）
  private runAppError(): void {
    const c = this.createClient();
    this.log('【RealtimeCalculate】表达式 "abc"');
    const call = c.RealtimeCalculate();
    call.on('data', (msg: calculation.CalculateResponse) => {
      this.log(`  data: success=${msg.success} error_message="${msg.error_message}"（RPC 状态仍为 OK）`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('status', (st: grpc.StatusObject) => {
      this.log(`  status: ${this.statusName(st.code)}`);
    });
    call.on('end', () => {
      this.done();
    });
    call.write(new calculation.CalculateRequest({ expression: 'abc', request_id: 'bad' }));
    call.end();
  }

  // 4. 调用服务端未实现的方法（proto 中声明、服务端未实现 → UNIMPLEMENTED）
  private runUnimplemented(): void {
    const c = this.createClient();
    this.log('【NotImplemented】proto 中声明、服务端未实现的方法');
    c.NotImplemented(new calculation.AddRequest({ num1: 1, num2: 2 }),
      (err: grpc.ServiceError | null, resp: calculation.AddResponse | undefined) => {
        if (err) {
          this.log(`  回调: ✗ ${err.message}`);
        } else {
          this.log(`  回调: ✓ ${resp?.expression}`);
        }
        this.done();
      });
  }

  // 5. 服务端端口未监听
  private runUnavailable(): void {
    // 把服务器地址的端口改成 1（通常没有服务监听），模拟服务不可达
    const serverAddr: string = AppStorage.get<string>('serverAddr') || DEFAULT_SERVER_ADDR;
    const addr = `${serverAddr.substring(0, serverAddr.lastIndexOf(':'))}:1`;
    const c = this.createClient(addr);
    this.log(`【Add】连接 ${addr}（端口未监听）`);
    c.Add(new calculation.AddRequest({ num1: 1, num2: 2 }),
      (err: grpc.ServiceError | null) => {
        this.report('结果', err);
        this.done();
      });
  }

  private actions(): DemoAction[] {
    return [
      { title: 'INVALID_ARGUMENT', subtitle: 'Fibonacci(count=0)：服务端参数校验失败',
        symbol: $r('sys.symbol.exclamationmark_circle_fill'), tint: Theme.orange, run: () => {
          this.runInvalid();
        } },
      { title: '流中途出错', subtitle: 'TransformPipeline：第 2 步 sqrt(-1)',
        symbol: $r('sys.symbol.xmark_circle'), tint: Theme.red, run: () => {
          this.runMidStreamError();
        } },
      { title: '业务级错误', subtitle: '表达式 "abc"：RPC 状态 OK，但 success=false',
        symbol: $r('sys.symbol.info_circle'), tint: Theme.purple, run: () => {
          this.runAppError();
        } },
      { title: 'UNIMPLEMENTED', subtitle: 'NotImplemented：proto 中已声明，但服务端未实现',
        symbol: $r('sys.symbol.ellipsis_circle'), tint: Theme.indigo, run: () => {
          this.runUnimplemented();
        } },
      { title: 'UNAVAILABLE', subtitle: '连接未监听的端口',
        symbol: $r('sys.symbol.dot_radiowaves_left_and_right'), tint: Theme.teal, run: () => {
          this.runUnavailable();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '错误与状态码',
        subtitle: '006 · Errors & Status Codes',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '错误与状态码',
          desc: 'gRPC 状态码经 error 事件 / 回调返回（err.code、err.details），并区分“RPC 失败”与“RPC 成功但业务失败”。'
        })
        DemoActionGroup({ header: '错误场景', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
