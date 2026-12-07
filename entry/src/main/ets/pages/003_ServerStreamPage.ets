/**
 * 003 服务端流：metadata → data × N → status(trailers) → end 的事件序列，
 * 以及 ListHistory、暂停模式 read()、中途 cancel()。
 */

import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { DemoKit, LogBuffer } from '../utils/DemoKit';
import { DemoAction, DemoActionGroup, DemoLargeTitle, DemoTestPage } from '../components/DemoWidgets';
import { Theme } from '../components/DemoTheme';

@Entry
@Component
struct ServerStreamPage {
  @State logText: string = '';
  @State busy: boolean = false;
  private buf: LogBuffer = new LogBuffer();
  private client: calculation.CalculationServiceClient | null = null;
  private pending: grpc.SurfaceCall | null = null;
  private pulling: boolean = false;

  private log(line: string): void {
    this.logText = this.buf.push(line);
  }

  private start(): calculation.CalculationServiceClient {
    this.busy = true;
    this.client = DemoKit.createClient(getContext(this).resourceManager);
    return this.client;
  }

  private done(): void {
    this.pulling = false;
    this.pending = null;
    this.client?.close();
    this.client = null;
    this.busy = false;
  }

  aboutToDisappear(): void {
    this.pulling = false;
    this.pending?.cancel();
    this.client?.close();
    this.client = null;
  }

  // 1. 完整事件序列（含 'status' 事件里的 trailer）
  private runFibonacci(): void {
    const c = this.start();
    this.log('【Fibonacci(10)】观察事件顺序');
    let n = 0;
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 10 }));
    this.pending = call;
    call.on('metadata', (md: grpc.Metadata) => {
      this.log(`  metadata: x-server-mode=${(md.get('x-server-mode') ?? []).join(',')}`);
    });
    call.on('data', (msg: calculation.NumberResponse) => {
      n++;
      if (n <= 2 || n === 10) {
        this.log(`  data #${n}: fib[${msg.index}] = ${msg.value}`);
      } else if (n === 3) {
        this.log('  data ...');
      }
    });
    call.on('status', (st: grpc.StatusObject) => {
      const trailer = st.metadata.get('x-stream-count') ?? [];
      this.log(`  status: ${DemoKit.statusName(st.code)}  trailer x-stream-count=${trailer.join(',')}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（共 ${n} 条）`);
      this.done();
    });
  }

  // 2. 暂停模式：不注册 'data'，用 read() 主动拉取
  private runPaused(): void {
    const c = this.start();
    this.log('【Fibonacci(5)】暂停模式 read()');
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 5 }));
    this.pending = call;
    this.pulling = true;
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.on('status', (st: grpc.StatusObject) => {
      this.log(`  status: ${DemoKit.statusName(st.code)}`);
    });
    call.on('end', () => {
      this.log('  end');
      this.done();
    });
    const pull = (): void => {
      if (!this.pulling) {
        return;
      }
      const msg = call.read();
      if (msg === null) {
        // 暂无数据：稍后再试
        setTimeout(pull, 100);
      } else {
        this.log(`  read(): fib[${msg.index}] = ${msg.value}`);
        setTimeout(pull, 0);
      }
    };
    pull();
  }

  // 3. 中途取消
  private runCancel(): void {
    const c = this.start();
    this.log('【Fibonacci(100)】1 秒后 cancel()');
    let n = 0;
    const call = c.Fibonacci(new calculation.FibonacciRequest({ count: 100 }));
    this.pending = call;
    call.on('data', () => {
      n++;
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}（已收到 ${n} 条）`);
      this.done();
    });
    call.on('end', () => {
      this.log(`  end（共 ${n} 条）`);
      this.done();
    });
    setTimeout(() => {
      call.cancel();
    }, 1000);
  }

  // 4. ListHistory
  private runHistory(): void {
    const c = this.start();
    this.log('【ListHistory(limit=5)】');
    const call = c.ListHistory(new calculation.ListHistoryRequest({ limit: 5 }));
    this.pending = call;
    call.on('data', (rec: calculation.CalculationRecord) => {
      this.log(`  data: ${rec.operation}(${rec.num1}, ${rec.num2}) = ${rec.result}`);
    });
    call.on('error', (err: grpc.ServiceError) => {
      this.log(`  error: ${DemoKit.errText(err)}`);
      this.done();
    });
    call.on('end', () => {
      this.log('  end');
      this.done();
    });
  }

  private actions(): DemoAction[] {
    return [
      { title: 'Fibonacci 事件序列', subtitle: 'metadata → data × 10 → status(trailer) → end',
        symbol: $r('sys.symbol.play_fill'), tint: Theme.blue, run: () => {
          this.runFibonacci();
        } },
      { title: '暂停模式 read()', subtitle: '不注册 data 事件，用 read() 主动拉取',
        symbol: $r('sys.symbol.arrow_clockwise'), tint: Theme.teal, run: () => {
          this.runPaused();
        } },
      { title: '中途 cancel()', subtitle: 'Fibonacci(100)，1 秒后取消',
        symbol: $r('sys.symbol.xmark_circle'), tint: Theme.red, run: () => {
          this.runCancel();
        } },
      { title: 'ListHistory', subtitle: 'limit=5，返回最近计算记录',
        symbol: $r('sys.symbol.doc_text'), tint: Theme.purple, run: () => {
          this.runHistory();
        } }
    ];
  }

  build() {
    Column() {
      DemoTestPage({
        title: '服务端流',
        subtitle: '003 · Server Streaming',
        log: this.logText,
        busy: this.busy,
        onClear: () => {
          this.logText = this.buf.clear();
        }
      }) {
        DemoLargeTitle({
          title: '服务端流',
          desc: '观察 metadata → data × N → status → end 的事件顺序，并验证暂停读取与中途取消。'
        })
        DemoActionGroup({ header: '调用测试', items: this.actions(), isEnabled: !this.busy })
      }
    }
  }
}
