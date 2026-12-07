/**
 * 001 四种通信模式：一元 / 服务端流 / 客户端流 / 双向流，各用生成的
 * CalculationServiceClient 验证一次完整调用（grpc-node 调用风格）。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { DemoTopBar, DemoButton, DemoLogView } from '../components/DemoWidgets';

@Entry
@Component
struct FourModesPage {
  @State logText: string = '点击按钮，分别验证四种通信模式';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.busy = true;
    this.client = DemoKit.createClient(getContext(this).resourceManager);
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

  // ── 1. 一元 ─────────────────────────────────────────────────────────────

  private runUnary(): void {
    const c = this.start();
    this.log('【一元】Add(10, 32)');
    const t0 = Date.now();
    c.Add(new calculation.AddRequest({ num1: 10, num2: 32 }),
      (err: grpc.ServiceError | null, resp?: calculation.AddResponse) => {
        if (err) {
          this.log(`  ✗ ${DemoKit.errText(err)}`);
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
      this.log(`  ✗ ${DemoKit.errText(err)}`);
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
        this.log(`  ✗ ${DemoKit.errText(err)}`);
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
      this.log(`  ✗ ${DemoKit.errText(err)}`);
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

  build() {
    Column() {
      DemoTopBar({ title: '001 四种通信模式' })
      Flex({ wrap: FlexWrap.Wrap }) {
        DemoButton({ label: '一元 Add', isEnabled: !this.busy, onTap: () => {
          this.runUnary();
        } })
        DemoButton({ label: '服务端流 Fibonacci', isEnabled: !this.busy, onTap: () => {
          this.runServerStream();
        } })
        DemoButton({ label: '客户端流 Sum', isEnabled: !this.busy, onTap: () => {
          this.runClientStream();
        } })
        DemoButton({ label: '双向流 Realtime', isEnabled: !this.busy, onTap: () => {
          this.runDuplex();
        } })
        DemoButton({ label: '清空日志', isEnabled: true, onTap: () => {
          this.logText = this.buf.clear();
        } })
      }
      .width('100%')
      DemoLogView({ log: this.logText, busy: this.busy })
    }
    .width('100%')
    .height('100%')
    .padding(16)
  }
}
