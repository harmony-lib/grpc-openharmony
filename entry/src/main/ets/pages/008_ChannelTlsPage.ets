/**
 * 008 通道与 TLS：连接状态轮询、waitForReady、TCP/TLS 握手不匹配、通道选项。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { GrpcTls } from '../utils/GrpcTls';
import { DemoTopBar, DemoButton, DemoLogView } from '../components/DemoWidgets';

@Entry
@Component
struct ChannelTlsPage {
  @State logText: string = '点击按钮验证通道状态与 TLS';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private timer: number = -1;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(useTls: boolean, addr: string = DemoKit.serverAddr()): calculation.CalculationServiceClient {
    this.busy = true;
    this.client = DemoKit.createClientWith(getContext(this).resourceManager, useTls, addr);
    return this.client;
  }

  private done(): void {
    if (this.timer >= 0) {
      clearInterval(this.timer);
      this.timer = -1;
    }
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.done();
  }

  // 1. 连接状态：IDLE → CONNECTING → READY，每 200ms 轮询一次
  private runState(): void {
    const c = this.start(DemoKit.useTls());
    this.log(`【连接状态】${DemoKit.transport()} → ${DemoKit.serverAddr()}`);
    let last = -1;
    const t0 = Date.now();
    const channel = c.getChannel();
    this.timer = setInterval(() => {
      const state = channel.getConnectivityState(true);
      if (state !== last) {
        this.log(`  ${Date.now() - t0} ms: ${DemoKit.stateName(state)}`);
        last = state;
      }
      if (state === grpc.connectivityState.READY ||
        state === grpc.connectivityState.TRANSIENT_FAILURE || Date.now() - t0 > 5000) {
        this.log(state === grpc.connectivityState.READY ? '  ✓ 通道就绪' : '  ✗ 未能就绪');
        this.done();
      }
    }, 200);
  }

  // 2. waitForReady：就绪或超时后回调
  private runWaitReady(): void {
    const c = this.start(DemoKit.useTls());
    const t0 = Date.now();
    this.log(`【waitForReady(3000)】${DemoKit.transport()}`);
    c.waitForReady(3000, (err?: Error) => {
      if (err) {
        this.log(`  ✗ ${err.message}，耗时 ${Date.now() - t0} ms`);
      } else {
        this.log(`  ✓ 就绪，耗时 ${Date.now() - t0} ms`);
      }
      this.done();
    });
  }

  // 3. 传输方式不匹配：明文客户端连 TLS 服务端 / TLS 客户端连明文服务端
  private runMismatch(useTls: boolean): void {
    const c = this.start(useTls);
    const label = useTls ? 'TLS 客户端' : 'TCP 明文客户端';
    const t0 = Date.now();
    this.log(`【${label}】Add → 若服务端传输方式不同，握手失败`);
    c.Add(new calculation.AddRequest({ num1: 1, num2: 2 }), (err: grpc.ServiceError | null) => {
      if (err) {
        this.log(`  ✗ ${DemoKit.errText(err)}，耗时 ${Date.now() - t0} ms`);
      } else {
        this.log(`  ✓ 服务端使用相同传输方式，调用成功，耗时 ${Date.now() - t0} ms`);
      }
      this.done();
    });
  }

  // 4. 通道选项：keepalive、user-agent、最大消息长度（TLS 时需附带主机名覆盖）
  private runOptions(): void {
    const opts: Partial<grpc.ChannelOptions> = {
      'grpc.keepalive_time_ms': 5000,
      'grpc.keepalive_timeout_ms': 2000,
      'grpc.keepalive_permit_without_calls': 1,
      'grpc.primary_user_agent': 'grpc-ohos-demo/2.0',
      'grpc.max_send_message_length': 4 * 1024 * 1024,
      'grpc.max_receive_message_length': 4 * 1024 * 1024,
      'grpc.ssl_target_name_override': DemoKit.useTls() ? GrpcTls.TARGET_NAME_OVERRIDE : ''
    };
    const rm = getContext(this).resourceManager;
    this.busy = true;
    this.client = new calculation.CalculationServiceClient(DemoKit.serverAddr(),
      DemoKit.useTls() ? GrpcTls.createSsl(rm) : grpc.credentials.createInsecure(), opts);
    const c = this.client;
    this.log('【通道选项】keepalive=5s, user-agent=grpc-ohos-demo/2.0, max_message=4MB');
    const keys = Object.keys(c.getChannel().getOptions());
    this.log(`  生效选项: ${keys.join(', ')}`);
    c.Add(new calculation.AddRequest({ num1: 20, num2: 22 }), (err: grpc.ServiceError | null) => {
      if (err) {
        this.log(`  ✗ ${DemoKit.errText(err)}`);
      } else {
        this.log('  ✓ Add(20, 22) = 42');
      }
      this.done();
    });
  }

  build() {
    Column() {
      DemoTopBar({ title: '008 通道状态与 TLS' })
      Flex({ wrap: FlexWrap.Wrap }) {
        DemoButton({ label: '连接状态轮询', isEnabled: !this.busy, onTap: () => {
          this.runState();
        } })
        DemoButton({ label: 'waitForReady', isEnabled: !this.busy, onTap: () => {
          this.runWaitReady();
        } })
        DemoButton({ label: '强制 TCP 明文', isEnabled: !this.busy, onTap: () => {
          this.runMismatch(false);
        } })
        DemoButton({ label: '强制 SSL/TLS', isEnabled: !this.busy, onTap: () => {
          this.runMismatch(true);
        } })
        DemoButton({ label: '通道选项', isEnabled: !this.busy, onTap: () => {
          this.runOptions();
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
