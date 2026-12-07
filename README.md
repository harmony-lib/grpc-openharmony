# grpc-openharmony

OpenHarmony/HarmonyOS 上的 gRPC 客户端库与演示工程。基于 gRPC C core（1.78.1 预编译静态库，含 BoringSSL），对外提供与 **grpc-node（@grpc/grpc-js）一致的前端 API**，支持 **TCP 明文（h2c）** 与 **SSL/TLS**（真实证书校验）两种传输。

- 库模块：`library`，包名 **`@ohos/grpc`**
- 演示模块：`entry`（保留原基础示例 + 新增 grpc-node 风格四模式演示页）
- 测试服务端：`grpc-server`（Go，实现全部 10 个 RPC，支持明文/TLS）

## 快速开始

### 1. 启动测试服务端（grpc-server/）

```bash
cd grpc-server

# TCP 明文（默认，兼容原基础示例），监听 0.0.0.0:8088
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
# ohpm install 后如提示 protobufjs 类型错误，执行一次声明补丁（见下文"注意事项"）
node scripts/patch-protobufjs-dts.js

devecocli build          # 或在 DevEco Studio 中构建
```

- API 12（5.0.0(12)），仅 `arm64-v8a`；hvigor modelVersion 6.1.1。
- 构建时 hvigor 自动执行 turbo-trans-protobuf 代码生成（见下文）。

### 3. 演示页

- **首页**：原基础示例（protobufjs + `buildRpcImpl`，点击文本发起 Add/Subtract），保持不变。
- **gRPC 客户端演示（grpc-node 风格）**：首页按钮进入 `pages/GrpcNodeDemo`。
  - 可编辑服务器地址，开关切换 **TCP 明文 / SSL/TLS**；
  - 覆盖一元、服务端流、客户端流、双向流四种模式（Add/Subtract、Fibonacci、Sum、BatchCalculate、RealtimeCalculate、TransformPipeline、ListHistory），含 metadata、错误码展示。
  - SSL 模式要求服务端以 `go run . -tls` 启动。

## 前端 API（与 grpc-node 一致）

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

// TCP 明文
const client = new calculation.CalculationServiceClient(
  '192.168.43.4:8088', grpc.credentials.createInsecure());

// SSL/TLS（自签服务端：证书 PEM 作为根证书 + 主机名覆盖）
const tlsClient = new calculation.CalculationServiceClient(
  '192.168.43.4:8088',
  grpc.credentials.createSsl(serverCertPem),
  { 'grpc.ssl_target_name_override': 'localhost' });

// 一元（回调风格，可带 Metadata / CallOptions）
client.Add({ num1: 10, num2: 32 }, (err, resp) => { /* err.code / err.details */ });

// 服务端流
const fib = client.Fibonacci({ count: 10 });
fib.on('data', (msg) => { /* ... */ });
fib.on('error', (err) => { /* ... */ });
fib.on('end', () => { /* ... */ });

// 客户端流（结果只走回调）
const sum = client.Sum((err, resp) => { /* resp.total/count/average */ });
sum.write(new calculation.NumberRequest({ value: 1 }));
sum.end();

// 双向流
const rt = client.RealtimeCalculate();
rt.on('data', (msg) => { /* ... */ });
rt.write(new calculation.CalculateRequest({ expression: '3 + 5', request_id: 'r1' }));
rt.end();

client.close();
```

语义要点（与 @grpc/grpc-js 对齐）：

- `createInsecure()` 为真正的 h2c 明文；`createSsl(rootCerts, privateKey?, certChain?, verifyOptions?)` 参数可为 PEM 内容或文件路径。
- C core 始终校验服务端证书；自签演示需传服务端 PEM 作根证书，并用 `grpc.ssl_target_name_override` 固定校验主机名。`rejectUnauthorized:false` 不支持（会抛错）。
- 错误以真实 gRPC 状态码返回（`ServiceError.code/details/metadata`）。
- 流事件：`data` / `error` / `end` / `status` / `metadata`（`response` 为 `metadata` 别名）。
- `close()`：可写/双向流等价 `end()`，只读流等价 `cancel()`；支持 `waitForReady`、deadline（`CallOptions.deadline`）。
- 服务端 API 不在本库范围内（调用会抛错）。

## Protobuf 转换方案（turbo-trans-protobuf + gRPC 插件）

采用 `ohos_grpc_node/README.md` 的方案二，构建期自动生成，无需手工维护序列化代码：

1. proto 文件放入 `entry/src/main/ets/turbo-trans-protobuf-generated/`（当前为 `calculation.proto`，10 个 RPC 覆盖四种模式）。
2. 根 `hvigorfile.ts` 注册 `turboTransProtobufPlugin`（依赖 `@hadss/turbo-trans-protobuf-plugin` 1.0.0-rc.4，见 `hvigor/hvigor-config.json5`）。
3. gRPC 插件二进制随仓库携带于 `tools/protoc-gen-ArkTS/`，`hvigorfile.ts` 构建前自动部署到 `.hvigor/cache/protoc-gen-ArkTS/`（protoc 与 ArkTS 基础插件由 turbo 插件自动下载）。
4. 生成 `calculation.ets`：ArkTS 消息类 + `serviceDef` + **grpc-node 风格 `CalculationServiceClient`**，其导入契约即本库：

```typescript
import { grpc as grpc_1, ServiceDefinition } from '@ohos/grpc';
// ...
grpc_1.makeGenericClientConstructor(serviceDef, 'CalculationService', undefined)
```

修改 proto 后重新构建即可同步生成代码；服务端 Go 代码用 protoc 重新生成：

```bash
cd grpc-server
protoc -I=pb --go_out=pb --go-grpc_out=pb pb/calculation.proto
```

## 工程结构

```
library/                     # @ohos/grpc（HAR）
  Index.ts                   # 入口：grpc 命名空间 + 兼容旧导出
  src/main/ts/               # grpc-js 风格 TS 门面（client/call/channel/metadata/credentials…）
  src/main/cpp/
    grpc_core.cpp/.h         # gRPC C core 封装（每调用私有 pluck CQ，libuv 线程异步）
    grpc_napi.cpp            # v2 NAPI 桥（grpcChannelCreate/grpcCallCreate… 11 个导出）
    napi_init.cpp            # 模块注册（liblibrary.so），含旧版 grpcUnaryCall
    core/ napi/              # 旧版框架原生实现（保留，向后兼容）
    thirdparty/grpc/         # grpc 1.78.1 预编译静态库（Git LFS）
entry/                       # 演示 HAP
  src/main/ets/pages/Index.ets          # 原基础示例（保留）
  src/main/ets/pages/GrpcNodeDemo.ets   # grpc-node 风格四模式演示（TCP/SSL 切换）
  src/main/ets/utils/GrpcTls.ets        # TLS 凭据助手
  src/main/ets/turbo-trans-protobuf-generated/  # proto + 生成代码
grpc-server/                 # Go 测试服务端（10 RPC，明文/TLS）
  cmd/gencert/               # 自签证书生成
  cmd/smoketest/             # 全 RPC 冒烟测试
tools/protoc-gen-ArkTS/      # gRPC protoc 插件二进制（构建时自动部署）
protobufjs/index.d.ts        # 合并后的 protobufjs 类型声明（见下）
scripts/patch-protobufjs-dts.js
```

## 注意事项

- **protobufjs 声明补丁**：`@ohos/protobufjs` 3.0.1 的 `index.d.ts` 缺少 `Root.load/loadSync`、`toDescriptor`、`descriptor` 命名空间声明（运行时存在）。仓库根 `protobufjs/index.d.ts` 为合并后的完整声明；`ohpm install` 后如被还原则执行 `node scripts/patch-protobufjs-dts.js`。
- 旧接口（`buildRpcImpl`、`grpcUnaryCall`、`ets/grpc` 框架）全部保留，原基础示例不受影响；新代码请使用 `grpc` 命名空间。
- 原生层为单一 `liblibrary.so`、单一 gRPC core 实例；v2 桥导出带 `grpc` 前缀，避免与旧桥接函数重名。
- 预编译 `.a` 由 Git LFS 管理，克隆后需 `git lfs pull`。
- 真机运行需 hdc 可用（当前环境 hdc.exe 签名异常时，可用 DevEco Studio 运行）。