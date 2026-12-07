/**
 * 首页：服务器地址 / 传输方式设置 + 连通性检查 + 功能测试页导航。
 */

import { grpc } from '@ohos/grpc';
import { router } from '@kit.ArkUI';
import { DemoKit, DEFAULT_SERVER_ADDR, LogBuffer } from '../utils/DemoKit';
import { DemoButton } from '../components/DemoWidgets';

interface PageEntry {
  title: string;
  desc: string;
  url: string;
}

const PAGES: PageEntry[] = [
  { title: '001 四种通信模式', desc: '一元 / 服务端流 / 客户端流 / 双向流', url: 'pages/001_FourModesPage' },
  { title: '002 一元计算与 Metadata', desc: 'Add / Subtract / Multiply / Divide，请求与响应 metadata',
    url: 'pages/002_UnaryComputePage' },
  { title: '003 服务端流', desc: '事件序列、暂停模式 read()、中途取消', url: 'pages/003_ServerStreamPage' },
  { title: '004 客户端流', desc: 'write 回调、finish 事件、BatchCalculate', url: 'pages/004_ClientStreamPage' },
  { title: '005 双向流', desc: '边发边收、定时发送、ping-pong', url: 'pages/005_DuplexStreamPage' },
  { title: '006 错误与状态码', desc: 'INVALID_ARGUMENT / UNIMPLEMENTED / UNAVAILABLE', url: 'pages/006_ErrorPage' },
  { title: '007 超时与取消', desc: 'deadline、cancel()、waitForReady', url: 'pages/007_DeadlineCancelPage' },
  { title: '008 通道状态与 TLS', desc: '连接状态、waitForReady、TCP/TLS 握手、通道选项',
    url: 'pages/008_ChannelTlsPage' },
  { title: '009 并发调用', desc: '同一 channel 上并发一元与流式调用', url: 'pages/009_ConcurrencyPage' }
];

@Entry
@Component
struct Index {
  @StorageLink('serverAddr') serverAddr: string = DEFAULT_SERVER_ADDR;
  @StorageLink('useTls') useTls: boolean = false;
  @State logText: string = '设置服务器后，点击"连接测试"检查连通性';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: grpc.Client | null = null;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  aboutToDisappear(): void {
    this.client?.close();
    this.client = null;
  }

  // 连通性检查：按当前设置创建客户端并 waitForReady
  private testConnection(): void {
    if (this.busy) {
      return;
    }
    this.busy = true;
    const addr = DemoKit.serverAddr();
    this.log(`连接测试：${addr}（${DemoKit.transport()}）`);
    const client = DemoKit.createClientWith(getContext(this).resourceManager, this.useTls, addr);
    this.client = client;
    const t0 = Date.now();
    client.waitForReady(5000, (err?: Error) => {
      this.busy = false;
      if (err) {
        this.log(`  ✗ ${err.message}，耗时 ${Date.now() - t0} ms`);
      } else {
        this.log(`  ✓ 通道就绪，耗时 ${Date.now() - t0} ms，状态 ${DemoKit.stateName(client.getChannel().getConnectivityState(false))}`);
      }
      client.close();
      this.client = null;
    });
  }

  build() {
    Scroll() {
      Column({ space: 12 }) {
        Text('gRPC 客户端功能测试')
          .fontSize(20)
          .fontWeight(FontWeight.Bold)
          .width('100%')

        // ── 服务器设置 ─────────────────────────────────────────────────────
        Column({ space: 8 }) {
          Text('服务器地址（host:port）').fontSize(13).fontColor('#666666').width('100%')
          TextInput({ text: this.serverAddr, placeholder: DEFAULT_SERVER_ADDR })
            .width('100%')
            .height(40)
            .type(InputType.Normal)
            .onChange((v: string) => {
              this.serverAddr = v;
            })
          Row() {
            Text('SSL/TLS 加密传输').fontSize(15)
            Blank()
            Toggle({ type: ToggleType.Switch, isOn: this.useTls })
              .onChange((on: boolean) => {
                this.useTls = on;
              })
          }
          .width('100%')
          Text(this.useTls
            ? 'TLS 模式：服务端需 `go run . -tls`，使用 rawfile/grpc_server_cert.pem 作为根证书'
            : 'TCP 明文模式：服务端 `go run .`')
            .fontSize(12)
            .fontColor('#666666')
            .width('100%')
          DemoButton({ label: '连接测试', isEnabled: !this.busy, onTap: () => {
            this.testConnection();
          } })
        }
        .width('100%')
        .padding(12)
        .backgroundColor('#f5f5f5')
        .borderRadius(8)

        Text(this.logText)
          .fontSize(12)
          .fontFamily('monospace')
          .width('100%')
          .copyOption(CopyOptions.LocalDevice)

        // ── 功能测试页 ─────────────────────────────────────────────────────
        ForEach(PAGES, (p: PageEntry) => {
          Row() {
            Column({ space: 2 }) {
              Text(p.title).fontSize(15).fontWeight(FontWeight.Medium)
              Text(p.desc).fontSize(12).fontColor('#666666')
            }
            .layoutWeight(1)
            .alignItems(HorizontalAlign.Start)
            Text('›').fontSize(22).fontColor('#999999')
          }
          .width('100%')
          .padding(12)
          .borderRadius(8)
          .backgroundColor(Color.White)
          .onClick(() => {
            router.pushUrl({ url: p.url });
          })
        }, (p: PageEntry) => p.url)
      }
      .width('100%')
      .padding(16)
    }
    .width('100%')
    .height('100%')
    .backgroundColor('#eeeeee')
  }
}
