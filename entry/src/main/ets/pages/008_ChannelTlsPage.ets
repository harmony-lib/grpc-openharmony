/**
 * 008 通道与 TLS：连接状态轮询、waitForReady、TCP/TLS 握手不匹配、通道选项。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { GrpcTls } from '../utils/GrpcTls';
import { DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct ChannelTlsPage {
  @State logText: string = '';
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

  private actions(): DemoAction[] {
    return [
      { title: '连接状态轮询', subtitle: 'IDLE → CONNECTING → READY（每 200ms 读取一次）',
        symbol: $r('sys.symbol.wifi'), tint: Theme.blue, run: () => {
          this.runState();
        } },
      { title: 'waitForReady', subtitle: '等待通道就绪或 3 秒超时',
        symbol: $r('sys.symbol.checkmark_circle'), tint: Theme.green, run: () => {
          this.runWaitReady();
        } },
      { title: '强制 TCP 明文', subtitle: '忽略设置，以明文连接：服务端为 TLS 时握手失败',
        symbol: $r('sys.symbol.arrow_clockwise'), tint: Theme.orange, run: () => {
          this.runMismatch(false);
        } },
      { title: '强制 SSL/TLS', subtitle: '忽略设置，以 TLS 连接：服务端为明文时握手失败',
        symbol: $r('sys.symbol.lock_fill'), tint: Theme.indigo, run: () => {
          this.runMismatch(true);
        } },
      { title: '通道选项', subtitle: 'keepalive、user-agent、最大消息长度',
        symbol: $r('sys.symbol.gearshape'), tint: Theme.purple, run: () => {
          this.runOptions();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '通道状态与 TLS',
        subtitle: '008 · Channel & Transport Security',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '通道状态与 TLS',
          desc: '读取通道连接状态、waitForReady 等待就绪、TCP / TLS 握手匹配，以及自定义通道选项。'
        })
        DemoActionGroup({ header: '通道测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
