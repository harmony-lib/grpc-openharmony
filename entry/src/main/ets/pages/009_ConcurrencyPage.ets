/**
 * 009 并发调用：同一 channel 上并发一元 / 服务端流 / 双向流，
 * 验证多路复用与完成线程模型（无 libuv 线程占用）。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { DemoTopBar, DemoButton, DemoLogView } from '../components/DemoWidgets';

@Entry
@Component
struct ConcurrencyPage {
  @State logText: string = '点击按钮验证并发调用';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private calls: grpc.SurfaceCall[] = [];

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.busy = true;
    this.client = DemoKit.createClient(getContext(this).resourceManager);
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
            this.log(`  ✗ #${i}: ${DemoKit.errText(err)}`);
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
        this.log(`  ✗ 流 #${i}: ${DemoKit.errText(err)}`);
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
        this.log(`  ✗ 流 #${i}: ${DemoKit.errText(err)}`);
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
      this.log(`  一元: ${err ? '✗ ' + DemoKit.errText(err) : '✓ OK'}`);
      one();
    });
    const s = c.Fibonacci(new calculation.FibonacciRequest({ count: 5 }));
    this.calls.push(s);
    let sn = 0;
    s.on('data', () => {
      sn++;
    });
    s.on('error', (err: grpc.ServiceError) => {
      this.log(`  服务端流: ✗ ${DemoKit.errText(err)}`);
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
      this.log(`  双向流: ✗ ${DemoKit.errText(err)}`);
      one();
    });
    d.on('end', () => {
      this.log('  双向流: ✓ 1 条');
      one();
    });
    d.write(new calculation.CalculateRequest({ expression: '2 * 3', request_id: 'm' }));
  }

  build() {
    Column() {
      DemoTopBar({ title: '009 并发调用' })
      Flex({ wrap: FlexWrap.Wrap }) {
        DemoButton({ label: '一元 ×10', isEnabled: !this.busy, onTap: () => {
          this.runUnaryBurst();
        } })
        DemoButton({ label: '服务端流 ×6', isEnabled: !this.busy, onTap: () => {
          this.runStreamBurst();
        } })
        DemoButton({ label: '双向流 ×4', isEnabled: !this.busy, onTap: () => {
          this.runDuplexBurst();
        } })
        DemoButton({ label: '混合并发', isEnabled: !this.busy, onTap: () => {
          this.runMixed();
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
