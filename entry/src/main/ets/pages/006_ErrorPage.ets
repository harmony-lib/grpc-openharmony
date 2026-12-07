/**
 * 006 错误与状态码：INVALID_ARGUMENT、UNIMPLEMENTED、UNAVAILABLE，
 * 以及"RPC 成功但业务失败"的区别。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { DemoTopBar, DemoButton, DemoLogView } from '../components/DemoWidgets';
import buffer from '@ohos.buffer';

@Entry
@Component
struct ErrorPage {
  @State logText: string = '点击按钮验证各类错误状态';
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

  private report(label: string, err: grpc.ServiceError | null): void {
    if (err) {
      this.log(`  ${label}: ✗ ${DemoKit.errText(err)}`);
    } else {
      this.log(`  ${label}: ✓ OK`);
    }
  }

  // 1. 参数校验失败：服务端返回 INVALID_ARGUMENT（流式，状态经 'status'/'error' 事件给出）
  private runInvalid(): void {
    const c = this.start();
    this.log('【Fibonacci(count=0)】服务端参数校验');
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 0 }));
    call.on('status', (st: grpc.StatusObject) => {
      this.log(`  status 事件: ${DemoKit.statusName(st.code)} "${st.details}"`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error 事件: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.on('end', () => {
      this.log('  end');
      this.done();
    });
  }

  // 2. 流中途出错
  private runMidStreamError(): void {
    const c = this.start();
    this.log('【TransformPipeline】第 2 步 sqrt(-1)');
    const call = c.TransformPipeline();
    call.on('data', (r: calculation.TransformResult) => {
      this.log(`  data: step[${r.step_index}] → ${r.output}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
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
    const c = this.start();
    this.log('【RealtimeCalculate】表达式 "abc"');
    const call = c.RealtimeCalculate();
    call.on('data', (msg: calculation.CalculateResponse) => {
      this.log(`  data: success=${msg.success} error_message="${msg.error_message}"（RPC 状态仍为 OK）`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.on('status', (st: grpc.StatusObject) => {
      this.log(`  status: ${DemoKit.statusName(st.code)}`);
    });
    call.on('end', () => {
      this.done();
    });
    call.write(new calculation.CalculateRequest({ expression: 'abc', request_id: 'bad' }));
    call.end();
  }

  // 4. 调用不存在的方法
  private runUnimplemented(): void {
    const c = this.start();
    this.log('【/calculation.CalculationService/NotFound】不存在的方法');
    c.makeUnaryRequest(
      '/calculation.CalculationService/NotFound',
      (msg: calculation.AddRequest): buffer.Buffer => buffer.from(calculation.AddRequest.encode(msg)),
      (bytes: buffer.Buffer | ArrayBufferLike): calculation.AddResponse =>
        calculation.AddResponse.decode(bytes as ArrayBuffer)!,
      new calculation.AddRequest({ num1: 1, num2: 2 }),
      new grpc.Metadata(),
      (err: grpc.ServiceError | null) => {
        this.report('结果', err);
        this.done();
      });
  }

  // 5. 服务端端口未监听
  private runUnavailable(): void {
    const addr = DemoKit.withPort(DemoKit.serverAddr(), 1);
    const c = this.start(addr);
    this.log(`【Add】连接 ${addr}（端口未监听）`);
    c.Add(new calculation.AddRequest({ num1: 1, num2: 2 }),
      (err: grpc.ServiceError | null) => {
        this.report('结果', err);
        this.done();
      });
  }

  build() {
    Column() {
      DemoTopBar({ title: '006 错误与状态码' })
      Flex({ wrap: FlexWrap.Wrap }) {
        DemoButton({ label: 'INVALID_ARGUMENT', isEnabled: !this.busy, onTap: () => {
          this.runInvalid();
        } })
        DemoButton({ label: '流中途出错', isEnabled: !this.busy, onTap: () => {
          this.runMidStreamError();
        } })
        DemoButton({ label: '业务级错误', isEnabled: !this.busy, onTap: () => {
          this.runAppError();
        } })
        DemoButton({ label: 'UNIMPLEMENTED', isEnabled: !this.busy, onTap: () => {
          this.runUnimplemented();
        } })
        DemoButton({ label: 'UNAVAILABLE', isEnabled: !this.busy, onTap: () => {
          this.runUnavailable();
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
