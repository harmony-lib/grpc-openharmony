/**
 * 005 双向流：边发边收、按间隔发送、ping-pong 逐条交互。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct DuplexStreamPage {
  @State logText: string = '';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private pending: grpc.Call | null = null;
  private timer: number = -1;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.client = this.createClient();
    return this.client;
  }

  private done(): void {
    if (this.timer >= 0) {
      clearInterval(this.timer);
      this.timer = -1;
    }
    this.pending = null;
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.pending?.cancel();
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

  // 1. TransformPipeline：每 300ms 发送一步，响应边发边收
  private runPipeline(): void {
    const c = this.start();
    this.log('【TransformPipeline】每 300ms 发送一步');
    const call = c.TransformPipeline();
    this.pending = call;
    call.on('data', (r: calculation.TransformResult) => {
      this.log(`  data: step[${r.step_index}] type=${r.type} input=${r.input} → ${r.output}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('end', () => {
      this.log('  end');
      this.done();
    });
    const steps: calculation.TransformStep[] = [
      new calculation.TransformStep({ input: 2, type: calculation.TransformType.TRANSFORM_POWER, param: 10 }),
      new calculation.TransformStep({ input: 16, type: calculation.TransformType.TRANSFORM_SQRT }),
      new calculation.TransformStep({ input: -7, type: calculation.TransformType.TRANSFORM_ABS }),
      new calculation.TransformStep({ input: 1.5, type: calculation.TransformType.TRANSFORM_MULTIPLY, param: 4 }),
      new calculation.TransformStep({ input: 6, type: calculation.TransformType.TRANSFORM_ADD, param: 0.5 })
    ];
    let i = 0;
    this.timer = setInterval(() => {
      if (i < steps.length) {
        call.write(steps[i]);
        i++;
      } else {
        clearInterval(this.timer);
        this.timer = -1;
        call.end();
      }
    }, 300);
  }

  // 2. ping-pong：收到响应后再发下一条
  private runPingPong(): void {
    const c = this.start();
    this.log('【RealtimeCalculate】ping-pong 逐条交互');
    const exprs: string[] = ['1 + 2', '10 / 4', '3 * 7', '5 % 3'];
    const call = c.RealtimeCalculate();
    this.pending = call;
    let next = 0;
    const sendNext = (): void => {
      if (next < exprs.length) {
        const id = `ping-${next}`;
        this.log(`  write: "${exprs[next]}" (id=${id})`);
        call.write(new calculation.CalculateRequest({ expression: exprs[next], request_id: id }));
        next++;
      } else {
        call.end();
      }
    };
    call.on('data', (msg: calculation.CalculateResponse) => {
      this.log(`  data: id=${msg.request_id} "${msg.parsed_expression}" = ${msg.result} success=${msg.success}`);
      sendNext();
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（往返 ${next} 次）`);
      this.done();
    });
    sendNext();
  }

  // 3. 先注册监听再写（避免竞态）；连续写入后 end()
  private runBurst(): void {
    const c = this.start();
    this.log('【RealtimeCalculate】连发 20 条后 end()');
    const call = c.RealtimeCalculate();
    this.pending = call;
    let n = 0;
    call.on('data', (msg: calculation.CalculateResponse) => {
      n++;
      if (n <= 2 || n === 20) {
        this.log(`  data #${n}: ${msg.parsed_expression} = ${msg.result}`);
      } else if (n === 3) {
        this.log('  data ...');
      }
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${err.message}`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（共 ${n} 条）`);
      this.done();
    });
    for (let i = 0; i < 20; i++) {
      call.write(new calculation.CalculateRequest({ expression: `${i} + ${i}`, request_id: `r${i}` }));
    }
    call.end();
  }

  private actions(): DemoAction[] {
    return [
      { title: 'Pipeline 定时发送', subtitle: 'TransformPipeline：每 300ms 发送一步，响应边发边收',
        symbol: $r('sys.symbol.bolt_fill'), tint: Theme.blue, run: () => {
          this.runPipeline();
        } },
      { title: 'ping-pong 交互', subtitle: 'RealtimeCalculate：收到响应后再发下一条',
        symbol: $r('sys.symbol.arrow_2_circlepath'), tint: Theme.purple, run: () => {
          this.runPingPong();
        } },
      { title: '连发 20 条', subtitle: '连续写入 20 条后 end()',
        symbol: $r('sys.symbol.paperplane_fill'), tint: Theme.orange, run: () => {
          this.runBurst();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '双向流',
        subtitle: '005 · Bidirectional Streaming',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '双向流',
          desc: '读写双向独立进行：定时发送、ping-pong 逐条交互、连续发送。'
        })
        DemoActionGroup({ header: '调用测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
