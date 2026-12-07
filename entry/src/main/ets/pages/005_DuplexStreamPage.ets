/**
 * 005 双向流：边发边收、按间隔发送、ping-pong 逐条交互。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { DemoTopBar, DemoButton, DemoLogView } from '../components/DemoWidgets';

@Entry
@Component
struct DuplexStreamPage {
  @State logText: string = '点击按钮验证双向流 RPC';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private pending: grpc.SurfaceCall | null = null;
  private timer: number = -1;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.busy = true;
    this.client = DemoKit.createClient(getContext(this).resourceManager);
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
      this.log(`  error: ${DemoKit.errText(err)}`);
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
      this.log(`  error: ${DemoKit.errText(err)}`);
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
      this.log(`  error: ${DemoKit.errText(err)}`);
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

  build() {
    Column() {
      DemoTopBar({ title: '005 双向流' })
      Flex({ wrap: FlexWrap.Wrap }) {
        DemoButton({ label: 'Pipeline 定时发送', isEnabled: !this.busy, onTap: () => {
          this.runPipeline();
        } })
        DemoButton({ label: 'ping-pong 交互', isEnabled: !this.busy, onTap: () => {
          this.runPingPong();
        } })
        DemoButton({ label: '连发 20 条', isEnabled: !this.busy, onTap: () => {
          this.runBurst();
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
