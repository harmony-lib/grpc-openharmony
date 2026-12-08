/**
 * 功能测试页通用控件（iOS 风格）：
 *  - DemoPage        页面容器：分组背景 + 安全区适配
 *  - DemoTestPage    测试页骨架：导航栏 + 可滚动内容区 + 固定在底部的控制台
 *  - DemoNavBar      导航栏：返回、标题、服务器设置入口（半模态弹窗）
 *  - DemoLargeTitle  内容区大标题
 *  - DemoActionGroup 分组列表（图标 + 标题 + 副标题 + 箭头）
 *  - LogBuffer      控制台日志缓冲（见文件末尾）
 *  - DemoLogView     控制台：按时间逐行展示、按结果着色、支持清空
 */

import { router } from '@kit.ArkUI';
import hilog from '@ohos.hilog';
import { Theme } from './DemoTheme';

/** 分组列表中的一个测试项。 */
export interface DemoAction {
  title: string;
  subtitle: string;
  symbol: Resource;
  tint: string;
  run: () => void;
}

@Component
export struct DemoPage {
  @BuilderParam content: () => void = this.emptyContent;
  @StorageProp('statusBarHeight') statusBarHeight: number = 0;
  @StorageProp('navBarHeight') navBarHeight: number = 0;

  @Builder
  emptyContent() {
  }

  build() {
    Column() {
      this.content()
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.bg)
    .expandSafeArea([SafeAreaType.SYSTEM], [SafeAreaEdge.TOP, SafeAreaEdge.BOTTOM])
    .padding({
      top: this.getUIContext().px2vp(this.statusBarHeight) + 4,
      bottom: this.getUIContext().px2vp(this.navBarHeight) + 8
    })
  }
}

@Component
export struct DemoNavBar {
  @Prop title: string = '';
  @Prop subtitle: string = '';
  @StorageLink('serverAddr') serverAddr: string = DEFAULT_SERVER_ADDR;
  @StorageLink('useTls') useTls: boolean = false;
  @State showSheet: boolean = false;

  /** 服务器设置弹窗：地址 + 传输方式，所有测试页共用。 */
  @Builder
  sheetContent() {
    Column({ space: 14 }) {
      Column() {
        Row() {
          Text('服务器地址')
            .fontSize(16)
            .fontColor(Theme.label)
          TextInput({ text: this.serverAddr, placeholder: DEFAULT_SERVER_ADDR })
            .layoutWeight(1)
            .height(40)
            .fontSize(16)
            .textAlign(TextAlign.End)
            .placeholderColor(Theme.gray)
            .backgroundColor(Color.Transparent)
            .padding(0)
            .onChange((v: string) => {
              this.serverAddr = v;
            })
        }
        .width('100%')
        .height(54)
        .padding({ left: 16, right: 12 })

        Divider()
          .strokeWidth(0.5)
          .color(Theme.separator)
          .margin({ left: 16 })

        Row() {
          Column({ space: 2 }) {
            Text('SSL/TLS 加密传输')
              .fontSize(16)
              .fontColor(Theme.label)
            Text(this.useTls ? '使用 rawfile 中的服务端证书校验' : 'h2c 明文传输')
              .fontSize(12)
              .fontColor(Theme.labelSecondary)
          }
          .alignItems(HorizontalAlign.Start)
          .layoutWeight(1)
          Toggle({ type: ToggleType.Switch, isOn: this.useTls })
            .selectedColor(Theme.green)
            .onChange((on: boolean) => {
              this.useTls = on;
            })
        }
        .width('100%')
        .height(54)
        .padding({ left: 16, right: 16 })
      }
      .width('100%')
      .backgroundColor(Theme.card)
      .borderRadius(Theme.radius)

      Row({ space: 6 }) {
        SymbolGlyph(this.useTls ? $r('sys.symbol.lock_fill') : $r('sys.symbol.info_circle'))
          .fontSize(14)
          .fontColor([Theme.gray])
        Text(this.useTls
          ? 'TLS 模式：服务端需以 `go run . -tls` 启动，并信任 grpc_server_cert.pem'
          : 'TCP 明文模式：服务端以 `go run .` 启动')
          .fontSize(13)
          .fontColor(Theme.labelSecondary)
          .layoutWeight(1)
      }
      .width('100%')
      .alignItems(VerticalAlign.Top)

      Button('完成')
        .width('100%')
        .height(50)
        .fontSize(17)
        .fontWeight(FontWeight.Medium)
        .backgroundColor(Theme.blue)
        .borderRadius(Theme.radius)
        .onClick(() => {
          this.showSheet = false;
        })
    }
    .width('100%')
    .padding({ left: 16, right: 16, bottom: 24 })
  }

  build() {
    Row() {
      // 返回
      Row() {
        SymbolGlyph($r('sys.symbol.chevron_backward'))
          .fontSize(22)
          .fontColor([Theme.blue])
      }
      .width(36)
      .height(36)
      .borderRadius(18)
      .backgroundColor(Theme.card)
      .justifyContent(FlexAlign.Center)
      .onClick(() => {
        router.back();
      })

      Column({ space: 1 }) {
        Text(this.title)
          .fontSize(17)
          .fontWeight(FontWeight.Medium)
          .fontColor(Theme.label)
          .maxLines(1)
        if (this.subtitle.length > 0) {
          Text(this.subtitle)
            .fontSize(11)
            .fontColor(Theme.gray)
            .maxLines(1)
        }
      }
      .layoutWeight(1)
      .alignItems(HorizontalAlign.Center)
      .margin({ left: 8, right: 8 })

      // 服务器设置入口：传输方式标签 + 齿轮
      Row({ space: 8 }) {
        Text(this.useTls ? 'TLS' : 'TCP')
          .fontSize(12)
          .fontWeight(FontWeight.Medium)
          .fontColor(this.useTls ? Theme.green : Theme.orange)
          .padding({ left: 10, right: 10, top: 3, bottom: 3 })
          .backgroundColor(this.useTls ? 'rgba(52, 199, 89, 0.15)' : 'rgba(255, 149, 0, 0.15)')
          .borderRadius(10)
        Row() {
          SymbolGlyph($r('sys.symbol.gearshape'))
            .fontSize(18)
            .fontColor([Theme.blue])
        }
        .width(36)
        .height(36)
        .borderRadius(18)
        .backgroundColor(Theme.card)
        .justifyContent(FlexAlign.Center)
      }
      .onClick(() => {
        this.showSheet = true;
      })
    }
    .width('100%')
    .height(56)
    .padding({ left: 16, right: 16 })
    .bindSheet($$this.showSheet, this.sheetContent(), {
      height: SheetSize.FIT_CONTENT,
      backgroundColor: Theme.bg,
      showClose: true,
      dragBar: false,
      title: { title: '服务器设置', subtitle: this.serverAddr }
    } as SheetOptions)
  }
}

@Component
export struct DemoLargeTitle {
  @Prop title: string = '';
  @Prop desc: string = '';

  build() {
    Column({ space: 6 }) {
      Text(this.title)
        .fontSize(30)
        .fontWeight(FontWeight.Bold)
        .fontColor(Theme.label)
        .width('100%')
      if (this.desc.length > 0) {
        Text(this.desc)
          .fontSize(15)
          .fontColor(Theme.labelSecondary)
          .lineHeight(22)
          .width('100%')
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .padding({ top: 8, bottom: 6 })
  }
}

@Component
export struct DemoActionGroup {
  header: string = '';
  items: DemoAction[] = [];
  @Prop isEnabled: boolean = true;

  @Builder
  row(item: DemoAction) {
    Row({ space: 12 }) {
      Row() {
        SymbolGlyph(item.symbol)
          .fontSize(17)
          .fontColor([Color.White])
      }
      .width(32)
      .height(32)
      .borderRadius(9)
      .backgroundColor(item.tint)
      .justifyContent(FlexAlign.Center)

      Column({ space: 2 }) {
        Text(item.title)
          .fontSize(16)
          .fontColor(Theme.label)
          .maxLines(1)
        if (item.subtitle.length > 0) {
          Text(item.subtitle)
            .fontSize(12)
            .fontColor(Theme.labelSecondary)
            .maxLines(2)
        }
      }
      .layoutWeight(1)
      .alignItems(HorizontalAlign.Start)

      SymbolGlyph($r('sys.symbol.chevron_forward'))
        .fontSize(13)
        .fontColor([Theme.gray])
    }
    .width('100%')
    .constraintSize({ minHeight: 60 })
    .padding({ top: 12, bottom: 12, left: 14, right: 14 })
    .opacity(this.isEnabled ? 1 : 0.45)
    .stateStyles({
      normal: { .backgroundColor(Color.Transparent) },
      pressed: { .backgroundColor(Theme.pressed) }
    })
    .onClick(() => {
      if (this.isEnabled) {
        item.run();
      }
    })
  }

  build() {
    Column({ space: 8 }) {
      if (this.header.length > 0) {
        Text(this.header)
          .fontSize(13)
          .fontColor(Theme.labelSecondary)
          .margin({ left: 16 })
          .width('100%')
      }
      Column() {
        ForEach(this.items, (item: DemoAction, i: number) => {
          this.row(item)
          if (i < this.items.length - 1) {
            Divider()
              .strokeWidth(0.5)
              .color(Theme.separator)
              .margin({ left: 58 })
          }
        }, (item: DemoAction, i: number) => `${i}_${item.title}`)
      }
      .width('100%')
      .backgroundColor(Theme.card)
      .borderRadius(Theme.cardRadius)
      .clip(true)
    }
    .width('100%')
  }
}

@Component
export struct DemoLogView {
  @Link log: string;
  @Prop busy: boolean = false;
  onClear: () => void = () => {
  };
  private scroller: Scroller = new Scroller();

  private lines(): string[] {
    return this.log.length > 0 ? this.log.split('\n') : [];
  }

  private isStamped(text: string): boolean {
    return text.length >= 12 && text.startsWith('[');
  }

  private message(text: string): string {
    return this.isStamped(text) ? text.substring(12) : text;
  }

  private lineColor(text: string): string {
    const msg = this.message(text);
    if (msg.indexOf('✗') >= 0) {
      return Theme.consoleErr;
    }
    if (msg.trim().startsWith('【')) {
      return '#FFFFFF';
    }
    if (msg.indexOf('✓') >= 0) {
      return Theme.consoleOk;
    }
    if (msg.indexOf('error') >= 0 || msg.indexOf('失败') >= 0 || msg.indexOf('!') >= 0) {
      return Theme.consoleWarn;
    }
    return Theme.consoleText;
  }

  @Builder
  line(text: string) {
    Row() {
      Text(this.isStamped(text) ? text.substring(0, 10) : '')
        .fontSize(11)
        .fontColor(Theme.consoleTime)
        .fontFamily('monospace')
        .width(62)
        .flexShrink(0)
      Text(this.message(text))
        .fontSize(12)
        .fontColor(this.lineColor(text))
        .fontWeight(this.message(text).trim().startsWith('【') ? FontWeight.Medium : FontWeight.Normal)
        .fontFamily('monospace')
        .layoutWeight(1)
    }
    .width('100%')
    .alignItems(VerticalAlign.Top)
    .margin({ top: 2 })
  }

  build() {
    Column() {
      // 标题栏
      Row({ space: 8 }) {
        Row()
          .width(8)
          .height(8)
          .borderRadius(4)
          .backgroundColor(this.busy ? Theme.orange : Theme.green)
        Text('控制台')
          .fontSize(14)
          .fontWeight(FontWeight.Medium)
          .fontColor(Color.White)
        Text(this.busy ? '执行中' : `${this.lines().length} 行`)
          .fontSize(12)
          .fontColor(Theme.consoleTime)
        Blank()
        Row() {
          SymbolGlyph($r('sys.symbol.trash'))
            .fontSize(15)
            .fontColor([Theme.consoleTime])
        }
        .width(30)
        .height(30)
        .borderRadius(15)
        .justifyContent(FlexAlign.Center)
        .onClick(() => {
          this.onClear();
        })
      }
      .width('100%')
      .height(46)
      .padding({ left: 16, right: 6 })

      Divider()
        .strokeWidth(0.5)
        .color(Theme.consoleDivider)

      if (this.log.length === 0) {
        Column({ space: 10 }) {
          SymbolGlyph($r('sys.symbol.doc_text'))
            .fontSize(32)
            .fontColor(['rgba(255, 255, 255, 0.25)'])
          Text('暂无日志，点击上方测试项开始')
            .fontSize(13)
            .fontColor(Theme.consoleTime)
        }
        .width('100%')
        .layoutWeight(1)
        .justifyContent(FlexAlign.Center)
      } else {
        Scroll(this.scroller) {
          Column() {
            ForEach(this.lines(), (text: string) => {
              this.line(text)
            }, (text: string, i: number) => `${i}_${text}`)
          }
          .width('100%')
          .padding({ left: 12, right: 12, top: 10, bottom: 12 })
          .alignItems(HorizontalAlign.Start)
          .onAreaChange(() => {
            // 日志增长时自动跟随到底部
            this.scroller.scrollEdge(Edge.Bottom);
          })
        }
        .width('100%')
        .layoutWeight(1)
        .align(Alignment.Top)
        .scrollBar(BarState.Off)
      }
    }
    .width('100%')
    .backgroundColor(Theme.consoleBg)
    .borderRadius(Theme.cardRadius)
    .clip(true)
  }
}

/**
 * 测试页骨架：导航栏 + 可滚动内容区 + 固定在底部的控制台。
 */
@Component
export struct DemoTestPage {
  @Prop title: string = '';
  @Prop subtitle: string = '';
  @Link log: string;
  @Prop busy: boolean = false;
  onClear: () => void = () => {
  };
  @BuilderParam content: () => void = this.emptyContent;

  @Builder
  emptyContent() {
  }

  build() {
    DemoPage() {
      Column() {
        DemoNavBar({ title: this.title, subtitle: this.subtitle })

        Scroll() {
          Column({ space: 16 }) {
            this.content()
          }
          .width('100%')
          .padding({ left: 16, right: 16, top: 4, bottom: 12 })
          .alignItems(HorizontalAlign.Start)
        }
        .width('100%')
        .layoutWeight(1)
        .align(Alignment.Top)
        .scrollBar(BarState.Off)

        Column() {
          DemoLogView({ log: this.log, busy: this.busy, onClear: this.onClear })
        }
        .width('100%')
        .height('40%')
        .padding({ left: 16, right: 16 })
      }
      .width('100%')
      .height('100%')
    }
  }
}


/** 服务器默认地址（host:port），「设置」弹窗与各测试页共用。 */
export const DEFAULT_SERVER_ADDR: string = '192.168.137.1:8088';

/** 控制台日志缓冲：追加带时间戳的日志行、限制行数，同时输出到 hilog。 */
export class LogBuffer {
  private static readonly MAX_LINES: number = 200;
  private lines: string[] = [];

  /** 追加一行并返回当前完整日志文本。 */
  push(line: string): string {
    const ts = new Date().toTimeString().substring(0, 8);
    this.lines.push(`[${ts}] ${line}`);
    if (this.lines.length > LogBuffer.MAX_LINES) {
      this.lines.splice(0, this.lines.length - LogBuffer.MAX_LINES);
    }
    hilog.info(0x0001, 'GrpcDemo', '%{public}s', line);
    return this.lines.join('\n');
  }

  clear(): string {
    this.lines = [];
    return '';
  }
}
