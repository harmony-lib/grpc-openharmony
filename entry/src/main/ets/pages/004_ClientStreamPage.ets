/**
 * 004 客户端流：write() 多条 → end() → 回调得到唯一结果；
 * write 回调、'finish' 事件、BatchCalculate、取消。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { DemoTopBar, DemoButton, DemoLogView } from '../components/DemoWidgets';

@Entry
@Component
struct ClientStreamPage {
  @State logText: string = '点击按钮验证客户端流 RPC';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private pending: grpc.SurfaceCall | null = null;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.busy = true;
    this.client = DemoKit.createClient(getContext(this).resourceManager);
    return this.client;
  }

  private done(): void {
    this.pending = null;
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.pending?.cancel();
    this.client?.close();
    this.client = null;
  }

  // 1. Sum：带 write 回调 + 'finish' 事件
  private runSum(): void {
    const c = this.start();
    this.log('【Sum(1..5)】write() × 5 → end()');
    let acked = 0;
    const call = c.Sum((err: grpc.ServiceError | null, resp?: calculation.SumResponse) => {
      if (err) {
        this.log(`  ✗ ${DemoKit.errText(err)}`);
      } else {
        this.log(`  ✓ 回调: total=${resp!.total} count=${resp!.count} average=${resp!.average}`);
      }
      this.done();
    });
    this.pending = call;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.on('finish', () => {
      this.log(`  finish（发送端已半关闭，${acked} 条已确认）`);
    });
    for (let i = 1; i <= 5; i++) {
      call.write(new calculation.NumberRequest({ value: i }), (err?: Error) => {
        acked++;
        this.log(`  write #${i} ${err ? '失败: ' + err.message : '已发送'}`);
      });
    }
    call.end();
  }

  // 2. BatchCalculate：含一条失败项
  private runBatch(): void {
    const c = this.start();
    this.log('【BatchCalculate】4 条，其中 1 条除零');
    const call = c.BatchCalculate((err: grpc.ServiceError | null, resp?: calculation.BatchResult) => {
      if (err) {
        this.log(`  ✗ ${DemoKit.errText(err)}`);
      } else {
        this.log(`  ✓ success=${resp!.success_count} error=${resp!.error_count}`);
        resp!.items.forEach((it: calculation.BatchResultItem, i: number) => {
          this.log(`    #${i} ${it.operation}(${it.num1}, ${it.num2}) → ${it.success ? it.result : it.error_message}`);
        });
      }
      this.done();
    });
    this.pending = call;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.write(new calculation.BatchItem({ operation: 'add', num1: 1, num2: 2 }));
    call.write(new calculation.BatchItem({ operation: 'multiply', num1: 3, num2: 4 }));
    call.write(new calculation.BatchItem({ operation: 'divide', num1: 10, num2: 0 }));
    call.write(new calculation.BatchItem({ operation: 'modulo', num1: 7, num2: 2 }));
    call.end();
  }

  // 3. 不写入直接 end()：服务端返回 0 条的结果
  private runEmpty(): void {
    const c = this.start();
    this.log('【Sum】不写入直接 end()');
    const call = c.Sum((err: grpc.ServiceError | null, resp?: calculation.SumResponse) => {
      if (err) {
        this.log(`  ✗ ${DemoKit.errText(err)}`);
      } else {
        this.log(`  ✓ 回调: total=${resp!.total} count=${resp!.count} average=${resp!.average}`);
      }
      this.done();
    });
    this.pending = call;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.end();
  }

  // 4. 发送过程中取消
  private runCancel(): void {
    const c = this.start();
    this.log('【Sum】写入 2 条后 cancel()');
    const call = c.Sum((err: grpc.ServiceError | null) => {
      this.log(`  回调: ${DemoKit.errText(err!)}`);
      this.done();
    });
    this.pending = call;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.write(new calculation.NumberRequest({ value: 1 }));
    call.write(new calculation.NumberRequest({ value: 2 }));
    setTimeout(() => {
      call.cancel();
    }, 300);
  }

  build() {
    Column() {
      DemoTopBar({ title: '004 客户端流' })
      Flex({ wrap: FlexWrap.Wrap }) {
        DemoButton({ label: 'Sum + write 回调', isEnabled: !this.busy, onTap: () => {
          this.runSum();
        } })
        DemoButton({ label: 'BatchCalculate', isEnabled: !this.busy, onTap: () => {
          this.runBatch();
        } })
        DemoButton({ label: '空流 end()', isEnabled: !this.busy, onTap: () => {
          this.runEmpty();
        } })
        DemoButton({ label: '发送中 cancel()', isEnabled: !this.busy, onTap: () => {
          this.runCancel();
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
