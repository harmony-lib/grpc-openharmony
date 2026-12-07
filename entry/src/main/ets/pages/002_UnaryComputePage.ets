/**
 * 002 一元计算：Add / Subtract / Multiply / Divide 四个一元 RPC，
 * 并演示自定义请求 metadata、读取响应 metadata（服务端头部）。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { DemoTopBar, DemoButton, DemoLogView } from '../components/DemoWidgets';

@Entry
@Component
struct UnaryComputePage {
  @State logText: string = '点击按钮验证一元 RPC（可选 metadata）';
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

  private report(label: string, err: grpc.ServiceError | null, ok: boolean, text: string): void {
    if (err) {
      this.log(`  ✗ ${label}: ${DemoKit.errText(err)}`);
    } else {
      this.log(`  ${ok ? '✓' : '!'} ${label}: ${text}`);
    }
  }

  // 带 metadata 的一元调用：请求头 x-request-id，响应头 x-server-mode / x-request-id
  private runAdd(c: calculation.CalculationServiceClient, cb: () => void): void {
    const md = new grpc.Metadata();
    md.set('x-request-id', `req-${Date.now()}`);
    const call = c.Add(new calculation.AddRequest({ num1: 10, num2: 32 }), md,
      (err: grpc.ServiceError | null, resp?: calculation.AddResponse) => {
        this.report('Add(10, 32)', err, true, `${resp?.expression ?? ''}`);
        cb();
      });
    call.on('metadata', (m: grpc.Metadata) => {
      const mode = (m.get('x-server-mode') ?? []).join(',');
      const id = (m.get('x-request-id') ?? []).join(',');
      this.log(`  响应 metadata: x-server-mode=${mode} x-request-id=${id}`);
    });
  }

  private runAll(): void {
    const c = this.start();
    this.log(`串行执行四个一元 RPC [${DemoKit.transport()}]`);
    this.runAdd(c, () => {
      c.Subtract(new calculation.SubtractRequest({ num1: 42, num2: 7 }),
        (err: grpc.ServiceError | null, resp?: calculation.SubtractResponse) => {
          this.report('Subtract(42, 7)', err, true, `${resp?.expression ?? ''}`);
          c.Multiply(new calculation.MultiplyRequest({ num1: 6, num2: 7 }),
            (err2: grpc.ServiceError | null, resp2?: calculation.MultiplyResponse) => {
              this.report('Multiply(6, 7)', err2, true, `${resp2?.expression ?? ''}`);
              c.Divide(new calculation.DivideRequest({ num1: 10, num2: 4 }),
                (err3: grpc.ServiceError | null, resp3?: calculation.DivideResponse) => {
                  this.report('Divide(10, 4)', err3, true, `${resp3?.expression ?? ''}`);
                  c.Divide(new calculation.DivideRequest({ num1: 1, num2: 0 }),
                    (err4: grpc.ServiceError | null, resp4?: calculation.DivideResponse) => {
                      // 除零由业务语义表达（divided_by_zero=true），RPC 状态仍为 OK
                      this.report('Divide(1, 0)', err4, resp4?.divided_by_zero !== true,
                        `${resp4?.expression ?? ''} divided_by_zero=${resp4?.divided_by_zero}`);
                      this.done();
                    });
                });
            });
        });
    });
  }

  build() {
    Column() {
      DemoTopBar({ title: '002 一元计算与 Metadata' })
      Flex({ wrap: FlexWrap.Wrap }) {
        DemoButton({ label: 'Add（带 metadata）', isEnabled: !this.busy, onTap: () => {
          const c = this.start();
          this.runAdd(c, () => {
            this.done();
          });
        } })
        DemoButton({ label: '四个一元串行执行', isEnabled: !this.busy, onTap: () => {
          this.runAll();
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
