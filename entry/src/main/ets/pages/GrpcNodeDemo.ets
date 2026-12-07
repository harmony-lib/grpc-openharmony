/**
 * GrpcNodeDemo — grpc-node（@grpc/grpc-js）风格客户端演示页。
 *
 * 使用 turbo-trans-protobuf + gRPC 插件生成的 CalculationServiceClient，
 * API 与 grpc-node 完全一致：
 *   - new CalculationServiceClient(address, credentials, options?)
 *   - grpc.credentials.createInsecure()  → TCP 明文（h2c）
 *   - grpc.credentials.createSsl(pem)    → SSL/TLS（真实证书校验）
 *   - 一元 / 服务端流 / 客户端流 / 双向流 四种调用模式
 *
 * 服务端：grpc-server 目录
 *   TCP：go run .            （0.0.0.0:8088 明文）
 *   SSL：go run . -tls       （0.0.0.0:8088 TLS，证书见 cmd/gencert）
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { GrpcTls } from '../utils/GrpcTls';
import { router } from '@kit.ArkUI';
import hilog from '@ohos.hilog';

const TAG: string = 'GrpcNodeDemo';
const DOMAIN: number = 0x0001;

@Entry
@Component
struct GrpcNodeDemo {
  @State serverAddr: string = '192.168.43.4:8088';
  @State useTls: boolean = false;
  @State busy: boolean = false;
  @State logText: string = '选择传输方式后点击按钮开始演示';

  private appendLog(line: string): void {
    const ts = new Date().toTimeString().substring(0, 8);
    const next = `${this.logText}\n[${ts}] ${line}`;
    const lines = next.split('\n');
    this.logText = lines.length > 120 ? lines.slice(lines.length - 120).join('\n') : next;
    hilog.info(DOMAIN, TAG, '%{public}s', line);
  }

  private errText(err: grpc.ServiceError): string {
    return `code=${err.code} ${err.details}`;
  }

  /** 按当前 TCP/SSL 选择创建 grpc-node 风格客户端。 */
  private makeClient(): calculation.CalculationServiceClient {
    if (this.useTls) {
      const creds = GrpcTls.createSsl(getContext(this).resourceManager);
      return new calculation.CalculationServiceClient(this.serverAddr, creds, GrpcTls.channelOptions());
    }
    return new calculation.CalculationServiceClient(this.serverAddr, grpc.credentials.createInsecure());
  }

  // ── 一元调用（Unary）─────────────────────────────────────────────────────

  private demoUnary(): void {
    this.busy = true;
    const client = this.makeClient();
    this.appendLog(`Unary: Add(10, 32) → ${this.serverAddr} [${this.useTls ? 'SSL' : 'TCP'}]`);
    // 附带自定义 metadata（grpc-node 风格）
    const md = new grpc.Metadata();
    md.set('x-demo-client', 'grpc-openharmony');
    client.Add({ num1: 10, num2: 32 }, md, (err: grpc.ServiceError | null, resp?: calculation.AddResponse) => {
      if (err) {
        this.appendLog(`Add 失败: ${this.errText(err)}`);
        client.close();
        this.busy = false;
        return;
      }
      const sum = resp!.result;
      this.appendLog(`Add(10, 32) = ${sum}  (${resp!.expression})`);
      client.Subtract({ num1: sum, num2: 7 }, (err2: grpc.ServiceError | null, resp2?: calculation.SubtractResponse) => {
        if (err2) {
          this.appendLog(`Subtract 失败: ${this.errText(err2)}`);
        } else {
          this.appendLog(`Subtract(${sum}, 7) = ${resp2!.result}`);
        }
        client.close();
        this.busy = false;
      });
    });
  }

  // ── 服务端流（Server streaming）──────────────────────────────────────────

  private demoServerStream(): void {
    this.busy = true;
    const client = this.makeClient();
    this.appendLog('ServerStream: Fibonacci(count=10)');
    const call = client.Fibonacci({ count: 10 });
    let received = 0;
    call.on('data', (msg: calculation.NumberResponse) => {
      received++;
      this.appendLog(`  fib[${msg.index}] = ${msg.value}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.appendLog(`Fibonacci 错误: ${this.errText(err)}`);
      client.close();
      this.busy = false;
    });
    call.on('end', () => {
      this.appendLog(`Fibonacci 完成，共 ${received} 条`);
      client.close();
      this.busy = false;
    });
  }

  // ── 客户端流（Client streaming）──────────────────────────────────────────

  private demoClientStream(): void {
    this.busy = true;
    const client = this.makeClient();
    this.appendLog('ClientStream: Sum(1..5)');
    const call = client.Sum((err: grpc.ServiceError | null, resp?: calculation.SumResponse) => {
      if (err) {
        this.appendLog(`Sum 失败: ${this.errText(err)}`);
      } else {
        this.appendLog(`Sum: total=${resp!.total} count=${resp!.count} average=${resp!.average}`);
      }
      client.close();
      this.busy = false;
    });
    for (let i = 1; i <= 5; i++) {
      call.write(new calculation.NumberRequest({ value: i }));
    }
    call.end();
  }

  // ── 客户端流：批量计算（含错误项）────────────────────────────────────────

  private demoBatch(): void {
    this.busy = true;
    const client = this.makeClient();
    this.appendLog('ClientStream: BatchCalculate(add/multiply/divide/除零/未知操作)');
    const call = client.BatchCalculate((err: grpc.ServiceError | null, resp?: calculation.BatchResult) => {
      if (err) {
        this.appendLog(`BatchCalculate 失败: ${this.errText(err)}`);
      } else {
        this.appendLog(`Batch: 成功 ${resp!.success_count} 项，失败 ${resp!.error_count} 项`);
        for (const item of resp!.items) {
          if (item.success) {
            this.appendLog(`  ${item.num1} ${item.operation} ${item.num2} = ${item.result}`);
          } else {
            this.appendLog(`  ${item.operation}(${item.num1}, ${item.num2}) 失败: ${item.error_message}`);
          }
        }
      }
      client.close();
      this.busy = false;
    });
    call.write(new calculation.BatchItem({ operation: 'add', num1: 3, num2: 4 }));
    call.write(new calculation.BatchItem({ operation: 'multiply', num1: 6, num2: 7 }));
    call.write(new calculation.BatchItem({ operation: 'divide', num1: 10, num2: 4 }));
    call.write(new calculation.BatchItem({ operation: 'divide', num1: 1, num2: 0 }));
    call.write(new calculation.BatchItem({ operation: 'modulo', num1: 9, num2: 2 }));
    call.end();
  }

  // ── 双向流（Bidirectional streaming）─────────────────────────────────────

  private demoDuplex(): void {
    this.busy = true;
    const client = this.makeClient();
    this.appendLog('Duplex: RealtimeCalculate("3 + 5", "12.5 * 2", "10 / 4", "bad expr")');
    const call = client.RealtimeCalculate();
    let received = 0;
    call.on('data', (msg: calculation.CalculateResponse) => {
      received++;
      if (msg.success) {
        this.appendLog(`  [${msg.request_id}] ${msg.parsed_expression} = ${msg.result}`);
      } else {
        this.appendLog(`  [${msg.request_id}] 失败: ${msg.error_message}`);
      }
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.appendLog(`RealtimeCalculate 错误: ${this.errText(err)}`);
      client.close();
      this.busy = false;
    });
    call.on('end', () => {
      this.appendLog(`RealtimeCalculate 完成，共 ${received} 条响应`);
      client.close();
      this.busy = false;
    });
    const exprs: string[] = ['3 + 5', '12.5 * 2', '10 / 4', 'bad expr'];
    for (let i = 0; i < exprs.length; i++) {
      call.write(new calculation.CalculateRequest({ expression: exprs[i], request_id: `req-${i + 1}` }));
    }
    call.end();
  }

  // ── 双向流：变换流水线 ───────────────────────────────────────────────────

  private demoPipeline(): void {
    this.busy = true;
    const client = this.makeClient();
    this.appendLog('Duplex: TransformPipeline(×3 → +4 → √ → ^2)');
    const call = client.TransformPipeline();
    call.on('data', (msg: calculation.TransformResult) => {
      this.appendLog(`  step[${msg.step_index}] ${msg.input} → ${msg.output}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.appendLog(`TransformPipeline 错误: ${this.errText(err)}`);
      client.close();
      this.busy = false;
    });
    call.on('end', () => {
      this.appendLog('TransformPipeline 完成');
      client.close();
      this.busy = false;
    });
    call.write(new calculation.TransformStep({ input: 2, type: calculation.TransformType.TRANSFORM_MULTIPLY, param: 3 }));
    call.write(new calculation.TransformStep({ input: 6, type: calculation.TransformType.TRANSFORM_ADD, param: 4 }));
    call.write(new calculation.TransformStep({ input: 10, type: calculation.TransformType.TRANSFORM_SQRT, param: 0 }));
    call.write(new calculation.TransformStep({ input: 10, type: calculation.TransformType.TRANSFORM_POWER, param: 2 }));
    call.end();
  }

  // ── 服务端流：历史记录 ───────────────────────────────────────────────────

  private demoHistory(): void {
    this.busy = true;
    const client = this.makeClient();
    this.appendLog('ServerStream: ListHistory(limit=5)');
    const call = client.ListHistory({ limit: 5 });
    let received = 0;
    call.on('data', (msg: calculation.CalculationRecord) => {
      received++;
      this.appendLog(`  ${msg.operation}(${msg.num1}, ${msg.num2}) = ${msg.result}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.appendLog(`ListHistory 错误: ${this.errText(err)}`);
      client.close();
      this.busy = false;
    });
    call.on('end', () => {
      this.appendLog(`ListHistory 完成，共 ${received} 条（先运行 Unary/Batch 产生记录）`);
      client.close();
      this.busy = false;
    });
  }

  // ── UI ───────────────────────────────────────────────────────────────────

  @Builder
  demoButton(label: string, action: () => void) {
    Button(label)
      .fontSize(14)
      .height(38)
      .margin({ right: 8, bottom: 8 })
      .enabled(!this.busy)
      .onClick(action)
  }

  build() {
    Column() {
      Row() {
        Button('← 返回')
          .fontSize(14)
          .height(36)
          .backgroundColor('#666666')
          .onClick(() => {
            router.back();
          })
        Text('gRPC 客户端演示（grpc-node 风格）')
          .fontSize(17)
          .fontWeight(FontWeight.Bold)
          .margin({ left: 12 })
      }
      .width('100%')
      .margin({ bottom: 12 })

      Row() {
        Text('服务器')
          .fontSize(14)
        TextInput({ text: this.serverAddr })
          .fontSize(14)
          .height(38)
          .layoutWeight(1)
          .margin({ left: 8, right: 12 })
          .onChange((value: string) => {
            this.serverAddr = value;
          })
        Text(this.useTls ? 'SSL/TLS' : 'TCP 明文')
          .fontSize(14)
          .fontColor(this.useTls ? '#0a59f7' : '#666666')
        Toggle({ type: ToggleType.Switch, isOn: this.useTls })
          .margin({ left: 6 })
          .onChange((isOn: boolean) => {
            this.useTls = isOn;
            this.appendLog(`传输方式切换为 ${isOn ? 'SSL/TLS（服务端需 go run . -tls）' : 'TCP 明文（go run .）'}`);
          })
      }
      .width('100%')
      .margin({ bottom: 12 })

      Flex({ wrap: FlexWrap.Wrap }) {
        this.demoButton('一元 Add/Subtract', () => { this.demoUnary(); })
        this.demoButton('服务端流 Fibonacci', () => { this.demoServerStream(); })
        this.demoButton('客户端流 Sum', () => { this.demoClientStream(); })
        this.demoButton('客户端流 Batch', () => { this.demoBatch(); })
        this.demoButton('双向流 Realtime', () => { this.demoDuplex(); })
        this.demoButton('双向流 Pipeline', () => { this.demoPipeline(); })
        this.demoButton('服务端流 History', () => { this.demoHistory(); })
        this.demoButton('清空日志', () => { this.logText = ''; })
      }
      .width('100%')

      Scroll() {
        Text(this.logText)
          .fontSize(12)
          .fontFamily('monospace')
          .width('100%')
          .textAlign(TextAlign.Start)
      }
      .layoutWeight(1)
      .width('100%')
      .backgroundColor('#f5f5f5')
      .borderRadius(8)
      .padding(8)
      .align(Alignment.TopStart)
    }
    .width('100%')
    .height('100%')
    .padding(16)
  }
}