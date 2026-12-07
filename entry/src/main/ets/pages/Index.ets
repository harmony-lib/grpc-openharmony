/**
 * 首页：仅提供功能测试页列表与跳转（iOS 分组列表风格）。
 * 服务器地址 / 传输方式在各个测试页右上角「设置」中配置。
 */

import { router } from '@kit.ArkUI';
import { Theme } from '../components/DemoTheme';
import { DemoPage } from '../components/DemoWidgets';

interface PageEntry {
  index: string;
  title: string;
  desc: string;
  url: string;
  tint: string;
}

interface PageSection {
  header: string;
  items: PageEntry[];
}

const SECTIONS: PageSection[] = [
  {
    header: '基础调用',
    items: [
      { index: '001', title: '四种通信模式', desc: '一元 / 服务端流 / 客户端流 / 双向流',
        url: 'pages/001_FourModesPage', tint: Theme.blue },
      { index: '002', title: '一元计算与 Metadata', desc: 'Add / Subtract / Multiply / Divide，请求与响应 metadata',
        url: 'pages/002_UnaryComputePage', tint: Theme.teal },
      { index: '003', title: '服务端流', desc: '事件序列、暂停模式 read()、中途取消',
        url: 'pages/003_ServerStreamPage', tint: Theme.indigo },
      { index: '004', title: '客户端流', desc: 'write 回调、finish 事件、BatchCalculate',
        url: 'pages/004_ClientStreamPage', tint: Theme.purple },
      { index: '005', title: '双向流', desc: '边发边收、定时发送、ping-pong',
        url: 'pages/005_DuplexStreamPage', tint: Theme.pink }
    ]
  },
  {
    header: '异常处理',
    items: [
      { index: '006', title: '错误与状态码', desc: 'INVALID_ARGUMENT / UNIMPLEMENTED / UNAVAILABLE',
        url: 'pages/006_ErrorPage', tint: Theme.orange },
      { index: '007', title: '超时与取消', desc: 'deadline、cancel()、waitForReady',
        url: 'pages/007_DeadlineCancelPage', tint: Theme.red }
    ]
  },
  {
    header: '通道与并发',
    items: [
      { index: '008', title: '通道状态与 TLS', desc: '连接状态、waitForReady、TCP/TLS 握手、通道选项',
        url: 'pages/008_ChannelTlsPage', tint: Theme.green },
      { index: '009', title: '并发调用', desc: '同一 channel 上并发一元与流式调用',
        url: 'pages/009_ConcurrencyPage', tint: Theme.yellow }
    ]
  }
];

@Component
struct IndexGroup {
  header: string = '';
  items: PageEntry[] = [];

  @Builder
  row(p: PageEntry) {
    Row({ space: 14 }) {
      Text(p.index)
        .fontSize(13)
        .fontWeight(FontWeight.Bold)
        .fontColor(Color.White)
        .fontFamily('monospace')
        .textAlign(TextAlign.Center)
        .width(42)
        .height(42)
        .borderRadius(12)
        .backgroundColor(p.tint)

      Column({ space: 3 }) {
        Text(p.title)
          .fontSize(17)
          .fontColor(Theme.label)
          .maxLines(1)
        Text(p.desc)
          .fontSize(13)
          .fontColor(Theme.labelSecondary)
          .maxLines(1)
      }
      .layoutWeight(1)
      .alignItems(HorizontalAlign.Start)

      SymbolGlyph($r('sys.symbol.chevron_forward'))
        .fontSize(14)
        .fontColor([Theme.gray])
    }
    .width('100%')
    .constraintSize({ minHeight: 68 })
    .padding({ left: 14, right: 16, top: 10, bottom: 10 })
    .stateStyles({
      normal: { .backgroundColor(Color.Transparent) },
      pressed: { .backgroundColor(Theme.pressed) }
    })
    .onClick(() => {
      router.pushUrl({ url: p.url });
    })
  }

  build() {
    Column({ space: 8 }) {
      Text(this.header)
        .fontSize(13)
        .fontColor(Theme.labelSecondary)
        .margin({ left: 16 })
        .width('100%')
      Column() {
        ForEach(this.items, (p: PageEntry, i: number) => {
          this.row(p)
          if (i < this.items.length - 1) {
            Divider()
              .strokeWidth(0.5)
              .color(Theme.separator)
              .margin({ left: 70 })
          }
        }, (p: PageEntry) => p.url)
      }
      .width('100%')
      .backgroundColor(Theme.card)
      .borderRadius(Theme.cardRadius)
      .clip(true)
    }
    .width('100%')
  }
}

@Entry
@Component
struct Index {
  build() {
    Column() {
      DemoPage() {
        Scroll() {
          Column({ space: 20 }) {
            // 大标题
            Column({ space: 8 }) {
              Row({ space: 8 }) {
                Text('gRPC')
                  .fontSize(34)
                  .fontWeight(FontWeight.Bold)
                  .fontColor(Theme.label)
                Text('功能测试')
                  .fontSize(34)
                  .fontWeight(FontWeight.Bold)
                  .fontColor(Theme.blue)
              }
              Text('@ohos/grpc · grpc-node 风格客户端 · TCP / SSL/TLS')
                .fontSize(15)
                .fontColor(Theme.labelSecondary)
            }
            .width('100%')
            .alignItems(HorizontalAlign.Start)
            .padding({ top: 12, bottom: 4 })
  
            ForEach(SECTIONS, (s: PageSection) => {
              IndexGroup({ header: s.header, items: s.items })
            }, (s: PageSection) => s.header)
  
            Row({ space: 6 }) {
              SymbolGlyph($r('sys.symbol.gearshape'))
                .fontSize(13)
                .fontColor([Theme.gray])
              Text('服务器地址与传输方式可在各测试页右上角设置')
                .fontSize(12)
                .fontColor(Theme.gray)
            }
            .width('100%')
            .justifyContent(FlexAlign.Center)
            .padding({ top: 4, bottom: 16 })
          }
          .width('100%')
          .padding({ left: 16, right: 16 })
        }
        .width('100%')
        .height('100%')
        .scrollBar(BarState.Off)
        .align(Alignment.Top)
      }
    }
    .width('100%')
    .height('100%')
  }
}
