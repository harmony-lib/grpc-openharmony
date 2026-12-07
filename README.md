# grpc-openharmony

OpenHarmony/HarmonyOS 上的 gRPC **客户端**库与演示工程。基于 gRPC C core（1.78.1 预编译静态库，含 BoringSSL），对外提供与 **grpc-node（@grpc/grpc-js）一致的客户端 API**，支持 **TCP 明文（h2c）** 与 **SSL/TLS**（真实证书校验）两种传输。

- 库模块：`library`，包名 **`@ohos/grpc`**
- 演示模块：`entry`（9 个功能测试页，iOS 风格分组列表导航；服务器地址与传输方式在各页右上角「设置」中配置）
- 测试服务端：`grpc-server`（Go，实现全部 10 个 RPC，支持明文/TLS）

## 快速开始

### 1. 启动测试服务端（grpc-server/）

```bash
cd grpc-server

# TCP 明文，监听 0.0.0.0:8088
go run .

# SSL/TLS：先生成自签证书（一次），再以 TLS 模式启动
go run ./cmd/gencert        # 生成 certs/server.crt + server.key
go run . -tls

# 冒烟测试：验证全部 10 个 RPC（四种调用模式）
go run ./cmd/smoketest            # 明文
go run ./cmd/smoketest -tls       # TLS（真实证书校验）
```

证书 SAN 含 `localhost / 127.0.0.1 / 192.168.43.4`（可用 `-ip` 追加）。
`certs/server.crt` 已复制到应用资源 `entry/src/main/resources/rawfile/grpc_server_cert.pem`；
更换服务端 IP 后请重新生成证书并同步该文件。

### 2. 构建应用

```bash
devecocli build                   # 或在 DevEco Studio 中构建
devecocli build --build-mode release
```

- API 12（5.0.0(12)），仅 `arm64-v8a`；hvigor modelVersion 6.1.1。
- 构建时 hvigor 自动执行 turbo-trans-protobuf 代码生成（见下文）。

### 3. 功能测试页

首页只列出 9 个测试页的入口（按“基础调用 / 异常处理 / 通道与并发”分组）。每个测试页的右上角有**设置**按钮，可在半模态弹窗中填写服务器地址（`host:port`）并切换 TCP 明文 / SSL/TLS，对所有测试页生效。页面结构为：导航栏 → 大标题与分组测试项（图标 + 标题 + 副标题）→ 固定在底部的控制台（按时间逐行显示，✓ 绿色、✗ 红色，可清空）。

| 页面 | 验证内容 |
| --- | --- |
| 001 四种通信模式 | 一元 / 服务端流 / 客户端流 / 双向流各一次完整调用 |
| 002 一元计算与 Metadata | Add / Subtract / Multiply / Divide；请求 metadata、响应头 metadata |
| 003 服务端流 | `metadata → data → status → end` 事件序列、暂停模式 `read()`、中途 `cancel()` |
| 004 客户端流 | `write()` 回调、`finish` 事件、`BatchCalculate`、空流、发送中取消 |
| 005 双向流 | 边发边收、定时发送、ping-pong 逐条交互 |
| 006 错误与状态码 | `INVALID_ARGUMENT`、流中途出错、业务级错误、`UNIMPLEMENTED`（proto 中声明、服务端未实现的 `NotImplemented`）、`UNAVAILABLE` |
| 007 超时与取消 | deadline（`DEADLINE_EXCEEDED`）、`cancel()`（`CANCELLED`）、服务不可达（`UNAVAILABLE`） |
| 008 通道状态与 TLS | 连接状态轮询、`waitForReady()`、TCP/TLS 握手不匹配、通道选项 |
| 009 并发调用 | 同一 channel 上并发一元 / 服务端流 / 双向流 |

SSL 模式要求服务端以 `go run . -tls` 启动。

## 前端 API（与 grpc-node 一致）

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

// TCP 明文
const client = new calculation.CalculationServiceClient(
  '192.168.43.4:8088', grpc.credentials.createInsecure());

// SSL/TLS（自签服务端：证书 PEM 以 Buffer 作为根证书 + 主机名覆盖）
const tlsClient = new calculation.CalculationServiceClient(
  '192.168.43.4:8088',
  grpc.credentials.createSsl(serverCertPemBuffer),
  { 'grpc.ssl_target_name_override': 'localhost' });

// 一元：第 2/3 个参数可以是 Metadata 与 CallOptions（均可省略）
client.Add(new calculation.AddRequest({ num1: 10, num2: 32 }), (err, resp) => { /* err.code / err.details */ });
const md = new grpc.Metadata();
md.set('x-request-id', 'req-1');
client.Subtract(new calculation.SubtractRequest({ num1: 42, num2: 7 }), md, { deadline: 2000 }, (err, resp) => { /* ... */ });

// 服务端流（第二个参数可以是 CallOptions）
const fib = client.Fibonacci(new calculation.FibonacciRequest({ count: 10 }), { deadline: 5000 });
fib.on('metadata', (md) => { /* 响应头 */ });
fib.on('data', (msg) => { /* ... */ });
fib.on('status', (st) => { /* st.code / st.details / st.metadata（trailer）*/ });
fib.on('error', (err) => { /* ... */ });
fib.on('end', () => { /* ... */ });

// 客户端流（结果只走回调）
const sum = client.Sum((err, resp) => { /* resp.total / count / average */ });
sum.write(new calculation.NumberRequest({ value: 1 }));
sum.end();

// 双向流
const rt = client.RealtimeCalculate();
rt.on('data', (msg) => { /* ... */ });
rt.write(new calculation.CalculateRequest({ expression: '3 + 5', request_id: 'r1' }));
rt.end();

client.close();
```

生成客户端各方法的重载（以 `calculation.ets` 为准，演示页只用这些方法）：

| 模式 | 重载 |
| --- | --- |
| 一元 | `(request, callback)`、`(request, metadata, callback)`、`(request, options, callback)`、`(request, metadata, options, callback)` |
| 服务端流 | `(request, options?)`、`(request, metadata, options?)` |
| 客户端流 | `(callback)`、`(metadata, callback)`、`(options, callback)`、`(metadata, options, callback)` |
| 双向流 | `(options?)`、`(metadata, options?)` |

- 每个 RPC 同时以 proto 中的方法名和其小驼峰别名生成（与 grpc-node 一致，别名规则同 `lodash.camelcase`），例如 `Add` / `add`、`ListHistory` / `listHistory`；两者调用同一个方法。
- 一个 proto 文件里可以定义多个 service，每个 service 生成各自的客户端类。
- 请求消息既可以是生成的消息类实例（如 `new calculation.AddRequest({ num1: 1 })`），也可以是对应接口的普通对象（如 `{ num1: 1 }`）。

提供的接口（上游客户端部分）：

- `credentials`：`createInsecure` / `createSsl` / `createFromSecureContext` / `createFromMetadataGenerator` / `createFromGoogleCredential` / `createEmpty` / `combineChannelCredentials` / `combineCallCredentials`
- `Client`、`makeGenericClientConstructor`（`makeClientConstructor`）、`loadPackageDefinition`、`closeClient`、`waitForClientReady`、`getClientChannel`
- `Metadata`、`status`、`connectivityState`、`logVerbosity`、`propagate`、`compressionAlgorithms`
- 客户端拦截器：`Interceptor`、`InterceptorProvider`、`ListenerBuilder`、`RequesterBuilder`、`InterceptingCall` 等
- `StatusBuilder`、`load` / `loadObject`（与上游一致，调用即抛错）、`experimental`（`trace` / `log` / `CallStream` / `StatusOr`）
- `setLogger` / `setLogVerbosity`
- 类型：`ChannelOptions`、`CallOptions`、`ServiceDefinition`、`MethodDefinition`、`ServiceError`、`StatusObject`、`ClientUnaryCall` / `ClientReadableStream` / `ClientWritableStream` / `ClientDuplexStream`、服务端调用类型（`ServerUnaryCall`、`sendUnaryData`、`handleUnaryCall` 等）、`ServiceConfig` / `MethodConfig` / `RetryPolicy` 等

语义要点：

- `createInsecure()` 为 h2c 明文；`createSsl(rootCerts?, privateKey?, certChain?, verifyOptions?)` 参数为 PEM 内容的 `Buffer`（`@ohos.buffer`），`rootCerts` 省略时使用系统根证书。
- C core 始终校验服务端证书；自签服务端需把其证书 PEM 作为根证书，并用 `grpc.ssl_target_name_override` 固定校验主机名。`rejectUnauthorized:false` 与 `checkServerIdentity` 不支持（传入会抛错）。
- 错误携带真实 gRPC 状态码（`ServiceError.code / details / metadata`）。
- 流事件：`metadata` / `data` / `status` / `error` / `end`；可写流另有 `finish`（半关闭完成且全部写入已刷新后触发）与 `drain`（写入排队超过 16 条时 `write()` 返回 `false`，队列清空后触发），与 Node.js 流语义一致。
- 读背压：只读/双向流按 Node.js `Readable` 语义工作——挂 `data` 监听进入流动模式；`read()` 为暂停模式；未消费的消息最多缓冲 16 条，随后停止从网络拉取。
- `getAuthContext()`：所有调用对象均可取，TLS 通道上返回 `{ transportSecurityType: 'ssl' }`，最终状态到达后始终可用。
- 通道选项：所有 `grpc.*` 前缀、值为字符串或整数的选项按名称透传给 C core（如 `grpc.max_receive_message_length`、`grpc.keepalive_time_ms`、`grpc.default_authority`），C core 忽略未知的名称；`grpc-node.*` 仅存在于上游纯 JS 实现，此处忽略。
- deadline：通过 `CallOptions.deadline`（相对毫秒数或 `Date`）设置，一元调用用第 3 个参数传入，流式方法的重载直接接收，如 `client.Subtract(req, metadata, { deadline: 1000 }, callback)`、`client.Fibonacci(req, { deadline: 1000 })`、`client.Sum(metadata, { deadline: 1000 }, callback)`。
- `load` / `loadObject` 为抛错桩（与上游相同），消息代码在构建期生成并通过 `loadPackageDefinition` 加载。

## Protobuf 转换方案（turbo-trans-protobuf + gRPC 插件）

构建期自动生成，无需手工维护序列化代码：

1. proto 文件放入 `entry/src/main/ets/turbo-trans-protobuf-generated/`（当前为 `calculation.proto`，11 个 RPC 覆盖四种模式，其中 `NotImplemented` 在服务端故意不实现，用于演示 `UNIMPLEMENTED`）。
2. 根 `hvigorfile.ts` 注册 `turboTransProtobufPlugin`（依赖 `@hadss/turbo-trans-protobuf-plugin`，见 `hvigor/hvigor-config.json5`）。
3. gRPC 插件的源码在本仓库的 `turbo-trans-protobuf-GRPCPlugin/`，预编译的二进制随仓库携带于 `tools/protoc-gen-ArkTS/`，根 `hvigorfile.ts` 在构建前自动部署到 `.hvigor/cache/protoc-gen-ArkTS/`（二进制更新后会重新部署；protoc 与 ArkTS 基础插件由 turbo 插件自动下载）。
4. 生成 `calculation.ets`：ArkTS 消息类 + 服务定义 + **grpc-node 风格 `CalculationServiceClient`**，其导入契约即本库：

```typescript
import { grpc as grpc_1, ServiceDefinition } from '@ohos/grpc';
// ...
const _CalculationServiceClientBase = grpc_1.makeGenericClientConstructor(
  _CalculationServiceServiceDef, 'CalculationService', undefined);
```

修改 proto 后重新构建即可同步生成代码；服务端 Go 代码用 protoc 重新生成：

```bash
cd grpc-server
protoc -I=pb --go_out=pb --go-grpc_out=pb pb/calculation.proto
```

## 原生层设计（稳定性）

原生层只有一个 `libgrpc_napi.so`，分为两部分：

- `grpc_core.cpp/.h`：gRPC C core 封装（Channel、Call、完成队列与完成线程），承载全部逻辑。
- `grpc_napi.cpp`：薄 NAPI 桥，只做参数校验、调用非阻塞的 core 方法、经 `napi_threadsafe_function` 结算 Promise；所有导出都有异常防护。

要点：

- 所有 batch 在 JS 线程发起（`grpc_call_start_batch` 非阻塞），同一 call 上的操作天然串行，其他线程不触碰 `grpc_call`。
- 单一完成线程 + 共享 completion queue 负责分发完成事件，不占用 libuv 线程池，任意数量的并发流都不会阻塞 JS 运行时。
- 每个进行中的操作持有 `Call` 的 `shared_ptr`，保证有 batch 在途时 `grpc_call` 不会被销毁。
- 核心代码不使用 `abort()` / `GPR_ASSERT`，失败以状态值或异常报告，由 NAPI 层转成 JS 错误。
- 连接状态监听使用 C core 的 `grpc_channel_watch_connectivity_state`（非轮询）。
- 接收路径：最终状态（`RECV_STATUS_ON_CLIENT`）在调用创建时即挂起，与按需单条拉取的 `RECV_MESSAGE` 并行，因此 deadline、服务端取消、传输失败在应用不读取时也能被感知；OK 状态在读取到流结束后才交付（与上游一致）。

## 工程结构

```
library/                     # @ohos/grpc（HAR）
  Index.ts                   # 入口
  src/main/ts/               # grpc-node 风格 TS 门面（client / call / channel / metadata / credentials / interceptors）
  src/main/cpp/
    grpc_core.cpp/.h         # gRPC C core 封装
    grpc_napi.cpp            # NAPI 桥（grpcChannelCreate / grpcCallCreate / grpcCallSend … 12 个导出，元数据为并行数组）
    napi_init.cpp            # 模块注册（libgrpc_napi.so）
    types/libgrpc_napi/      # NAPI 类型声明
    thirdparty/grpc/         # grpc 1.78.1 预编译静态库（Git LFS）
entry/                       # 演示 HAP
  src/main/ets/pages/        # Index + 001 ~ 009 功能测试页
  src/main/ets/components/   # DemoTheme（设计令牌）、DemoWidgets（页面骨架 / 导航栏 / 分组列表 / 控制台）
  src/main/ets/utils/        # DemoKit（客户端工厂、日志）、GrpcTls（TLS 凭据）
  src/main/ets/turbo-trans-protobuf-generated/  # proto + 生成代码
grpc-server/                 # Go 测试服务端（11 RPC，明文/TLS）
  cmd/gencert/               # 自签证书生成
  cmd/smoketest/             # 全 RPC 冒烟测试
turbo-trans-protobuf-GRPCPlugin/  # gRPC protoc 插件源码（生成 CalculationServiceClient 等客户端绑定代码）
  src/protobuf_grpc.cpp      # 生成逻辑；修改后按其 README 编译
tools/protoc-gen-ArkTS/      # 上述插件编译出的二进制（Windows / Linux / macOS，构建时自动部署）
```

## 注意事项

- 预编译 `.a` 由 Git LFS 管理，克隆后需 `git lfs pull`。
- 真机运行需 hdc 可用（hdc.exe 签名异常时，可用 DevEco Studio 运行）。
