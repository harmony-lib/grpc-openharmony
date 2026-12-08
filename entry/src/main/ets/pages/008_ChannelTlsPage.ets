/**
 * 008 通道与 TLS：连接状态轮询、waitForReady、TCP/TLS 握手不匹配、通道选项。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import buffer from '@ohos.buffer';
import { DEFAULT_SERVER_ADDR, DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage, LogBuffer } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

/** grpc.connectivityState 枚举值（0 ~ 4）对应的名称。 */
const STATE_NAMES: string[] = ['IDLE', 'CONNECTING', 'READY', 'TRANSIENT_FAILURE', 'SHUTDOWN'];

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

  /**
   * 创建 gRPC 客户端，grpc-node 风格：new XxxClient(address, credentials, options?)。
   *  - address：服务器地址（host:port），来自导航栏「设置」弹窗，保存在 AppStorage；
   *  - useTls：本页的「强制 TCP 明文 / 强制 SSL/TLS」要忽略「设置」中的传输方式，所以由调用方显式传入；
   *  - credentials：TCP 明文用 createInsecure()；SSL/TLS 用 createSsl(rootCerts)。
   */
  private createClient(useTls: boolean, addr?: string): calculation.CalculationServiceClient {
    this.busy = true;
    const address: string = addr ?? (AppStorage.get<string>('serverAddr') || DEFAULT_SERVER_ADDR);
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

  // 1. 连接状态：IDLE → CONNECTING → READY，每 200ms 读取一次
  private runState(): void {
    const c = this.createClient(AppStorage.get<boolean>('useTls') ?? false);
    const channel = c.getChannel();
    this.log(`【连接状态】${channel.getTarget()}（每 200ms 调用 getConnectivityState(true)）`);
    let last = -1;
    const t0 = Date.now();
    this.timer = setInterval(() => {
      // 参数 true：通道处于 IDLE 时主动发起连接
      const state = channel.getConnectivityState(true);
      if (state !== last) {
        this.log(`  ${Date.now() - t0} ms: ${STATE_NAMES[state]}`);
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
    const c = this.createClient(AppStorage.get<boolean>('useTls') ?? false);
    const t0 = Date.now();
    this.log('【waitForReady(3000)】等待通道就绪，最长 3 秒');
    // waitForReady(deadline, callback)：deadline 是绝对时间，这里为当前时间 + 3000ms
    c.waitForReady(Date.now() + 3000, (err?: Error) => {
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
    const c = this.createClient(useTls);
    const label = useTls ? 'TLS 客户端' : 'TCP 明文客户端';
    const t0 = Date.now();
    this.log(`【${label}】Add → 若服务端传输方式不同，握手失败`);
    c.Add(new calculation.AddRequest({ num1: 1, num2: 2 }), (err: grpc.ServiceError | null) => {
      if (err) {
        this.log(`  ✗ ${err.message}，耗时 ${Date.now() - t0} ms`);
      } else {
        this.log(`  ✓ 服务端使用相同传输方式，调用成功，耗时 ${Date.now() - t0} ms`);
      }
      this.done();
    });
  }

  // 4. 通道选项：keepalive、user-agent、最大消息长度，作为构造函数的第三个参数传入
  private runOptions(): void {
    const useTls: boolean = AppStorage.get<boolean>('useTls') ?? false;
    const addr: string = AppStorage.get<string>('serverAddr') || DEFAULT_SERVER_ADDR;
    const opts: grpc.ClientOptions = {
      'grpc.keepalive_time_ms': 5000,
      'grpc.keepalive_timeout_ms': 2000,
      'grpc.keepalive_permit_without_calls': 1,
      'grpc.primary_user_agent': 'grpc-ohos-demo/2.0',
      'grpc.max_send_message_length': 4 * 1024 * 1024,
      'grpc.max_receive_message_length': 4 * 1024 * 1024,
      // 仅 TLS 需要：校验证书所用的主机名（同 createClient()）
      'grpc.ssl_target_name_override': useTls ? 'localhost' : ''
    };
    this.busy = true;
    if (useTls) {
      // TLS：服务端证书作为根证书（同 createClient()）
      const certBytes: Uint8Array = getContext(this).resourceManager.getRawFileContentSync('grpc_server_cert.pem');
      const rootCerts: buffer.Buffer = buffer.from(certBytes.buffer as ArrayBuffer);
      this.client = new calculation.CalculationServiceClient(addr, grpc.credentials.createSsl(rootCerts), opts);
    } else {
      this.client = new calculation.CalculationServiceClient(addr, grpc.credentials.createInsecure(), opts);
    }
    const c = this.client;
    this.log('【通道选项】keepalive=5s, user-agent=grpc-ohos-demo/2.0, max_message=4MB');
    this.log(`  生效选项: ${Object.keys(opts).join(', ')}`);
    c.Add(new calculation.AddRequest({ num1: 20, num2: 22 }), (err: grpc.ServiceError | null) => {
      if (err) {
        this.log(`  ✗ ${err.message}`);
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
