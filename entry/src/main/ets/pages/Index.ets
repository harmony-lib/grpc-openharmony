import { buildRpcImpl } from '@ohos/grpc';
import { calculation } from '../protobuf/calculation';
import { router } from '@kit.ArkUI';

// ── gRPC server address ───────────────────────────────────────────────────
const SERVER_ADDRESS = '192.168.43.4:8088';   // ← change to your server IP

@Entry
@Component
struct Index {
  @State message: string = 'Hello World';

  build() {
    RelativeContainer() {
      Text(this.message)
        .id('HelloWorld')
        .fontSize($r('app.float.page_text_font_size'))
        .fontWeight(FontWeight.Bold)
        .alignRules({
          center: { anchor: '__container__', align: VerticalAlign.Center },
          middle: { anchor: '__container__', align: HorizontalAlign.Center }
        })
        .onClick(() => {
          this.message = 'Calling gRPC...';

          // ── Create the protobufjs service stub ──────────────────────────
          const svc = calculation.CalculationService.create(buildRpcImpl(SERVER_ADDRESS, "CalculationService", "calculation"));

          // ── Add RPC call ────────────────────────────────────────────────
          svc.add({ num1: 10, num2: 32 })
            .then((addResp: calculation.AddResponse) => {
              const res = addResp.result ?? 0;
              this.message = `Add(10, 32) = ${res}`;
              console.log('[gRPC] Add result:', res.toString());

              // ── Subtract RPC call ───────────────────────────────────────
              return svc.subtract({ num1: res, num2: 7 });
            })
            .then((subResp: calculation.SubtractResponse) => {
              const res = subResp.result ?? 0;
              this.message += `\nSubtract(42, 7) = ${res}`;
              console.log('[gRPC] Subtract result:', res.toString());
            })
            .catch((err: Error) => {
              this.message = `gRPC error: ${err.message}`;
              console.error('[gRPC] error:', err.message);
            });
        })

      // ── grpc-node 风格演示入口（TCP/SSL，四种调用模式）──────────────────
      Button('gRPC 客户端演示（grpc-node 风格）')
        .id('GrpcNodeDemoEntry')
        .fontSize(15)
        .margin({ top: 24 })
        .alignRules({
          top: { anchor: 'HelloWorld', align: VerticalAlign.Bottom },
          middle: { anchor: '__container__', align: HorizontalAlign.Center }
        })
        .onClick(() => {
          router.pushUrl({ url: 'pages/GrpcNodeDemo' });
        })
    }
    .height('100%')
    .width('100%')
  }
}
