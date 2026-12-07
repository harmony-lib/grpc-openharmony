/**
 * 功能测试页通用控件：顶部栏（返回 + 标题 + 当前传输方式）、按钮、日志区。
 */

import { router } from '@kit.ArkUI';
import { DemoKit } from '../utils/DemoKit';

@Component
export struct DemoTopBar {
  @Prop title: string = '';

  build() {
    Row() {
      Button('←')
        .width(40)
        .height(36)
        .fontSize(16)
        .backgroundColor('#666666')
        .onClick(() => {
          router.back();
        })
      Column() {
        Text(this.title)
          .fontSize(17)
          .fontWeight(FontWeight.Bold)
        Text(`${DemoKit.serverAddr()}  ·  ${DemoKit.transport()}`)
          .fontSize(12)
          .fontColor('#666666')
          .margin({ top: 2 })
      }
      .layoutWeight(1)
      .margin({ left: 12 })
    }
    .width('100%')
    .margin({ bottom: 12 })
  }
}

@Component
export struct DemoButton {
  label: string = '';
  isEnabled: boolean = true;
  onTap: () => void = () => {
  };

  build() {
    Button(this.label)
      .fontSize(14)
      .height(38)
      .margin({ right: 8, bottom: 8 })
      .enabled(this.isEnabled)
      .onClick(() => {
        this.onTap();
      })
  }
}

@Component
export struct DemoLogView {
  @Link log: string;
  @Prop busy: boolean = false;

  build() {
    Column() {
      if (this.busy) {
        Progress({ value: 0, total: 100 })
          .width(28)
          .height(28)
          .margin({ bottom: 6 })
      }
      Scroll() {
        Text(this.log.length > 0 ? this.log : '（暂无日志）')
          .fontSize(12)
          .fontFamily('monospace')
          .width('100%')
          .textAlign(TextAlign.Start)
          .copyOption(CopyOptions.LocalDevice)
      }
      .layoutWeight(1)
      .width('100%')
      .align(Alignment.TopStart)
    }
    .layoutWeight(1)
    .width('100%')
    .backgroundColor('#f5f5f5')
    .borderRadius(8)
    .padding(8)
  }
}
