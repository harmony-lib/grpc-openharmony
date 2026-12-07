/**
 * 007 超时与取消：deadline（DEADLINE_EXCEEDED）、客户端 cancel（CANCELLED）、
 * waitForReady 把 UNAVAILABLE 变为等待。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { DemoTopBar, DemoButton, DemoLogView } from '../components/DemoWidgets';

@Entry
@Component
struct DeadlineCancelPage {
  @State logText: string = '点击按钮验证超时与取消';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(addr: string = DemoKit.serverAddr()): calculation.CalculationServiceClient {
    this.busy = true;
    this.client = DemoKit.createClientWith(getContext(this).resourceManager, DemoKit.useTls(), addr);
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
    const c = this.start();
    const t0 = Date.now();
    let n = 0;
    this.log('【Fibonacci(50)】deadline = 1000ms');
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 50 }), { deadline: 1000 });
    call.on('data', () => {
      n++;
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}，已收到 ${n} 条，耗时 ${Date.now() - t0} ms`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（共 ${n} 条）`);
      this.done();
    });
  }

  // 2. 客户端取消
  private runCancel(): void {
    const c = this.start();
    const t0 = Date.now();
    let n = 0;
    this.log('【Fibonacci(50)】1200ms 后 cancel()');
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 50 }));
    call.on('data', () => {
      n++;
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}，已收到 ${n} 条，耗时 ${Date.now() - t0} ms`);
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
    const c = this.start();
    this.log('【Add】发出后立即 cancel()');
    const call = c.Add(new calculation.AddRequest({ num1: 1, num2: 2 }),
      (err: grpc.ServiceError | null) => {
        this.log(`  回调: ${DemoKit.errText(err!)}`);
        this.done();
      });
    call.cancel();
  }

  // 4. waitForReady：端口未监听时，不立即 UNAVAILABLE，而是等到 deadline
  private runWaitForReady(): void {
    const addr = DemoKit.withPort(DemoKit.serverAddr(), 1);
    const c = this.start(addr);
    const t0 = Date.now();
    this.log(`【Add】${addr} waitForReady + deadline 2000ms（经 Metadata options）`);
    // grpc-node 写法：metadata.getOptions().waitForReady = true
    const md = new grpc.Metadata();
    md.getOptions().waitForReady = true;
    md.getOptions().deadline = 2000;
    c.Add(new calculation.AddRequest({ num1: 1, num2: 2 }), md,
      (err: grpc.ServiceError | null) => {
        this.log(`  回调: ${DemoKit.errText(err!)}，耗时 ${Date.now() - t0} ms`);
        this.done();
      });
  }

  build() {
    Column() {
      DemoTopBar({ title: '007 超时与取消' })
      Flex({ wrap: FlexWrap.Wrap }) {
        DemoButton({ label: 'deadline 超时', isEnabled: !this.busy, onTap: () => {
          this.runDeadline();
        } })
        DemoButton({ label: '客户端 cancel()', isEnabled: !this.busy, onTap: () => {
          this.runCancel();
        } })
        DemoButton({ label: '一元立即取消', isEnabled: !this.busy, onTap: () => {
          this.runUnaryCancel();
        } })
        DemoButton({ label: 'waitForReady', isEnabled: !this.busy, onTap: () => {
          this.runWaitForReady();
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
