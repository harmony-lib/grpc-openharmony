# <center>grpc-openharmony</center>

本项目基于 [gRPC C core](https://github.com/grpc/grpc) 开发，以 TypeScript 客户端门面 + 官方 gRPC C core 原生传输的方式在 OpenHarmony/HarmonyOS 上实现 gRPC **客户端**（包名 `@ohos/grpc`），对外 API 与上游 `@grpc/grpc-js`（grpc-node）的客户端部分保持一致。

## 简介

grpc 是一个高性能远程过程调用（RPC）框架，旨在简化分布式系统中的服务通信。grpc 基于 HTTP/2 协议进行数据传输，支持简单 RPC、客户端流式 RPC、服务器流式 RPC 和双向流式 RPC 四种通信模式，具备低延迟、高吞吐、可双向通信等特性。

本仓库包含三部分：

- **`library`**：`@ohos/grpc` 库模块（HAR），基于 gRPC C core（1.78.1 预编译静态库，含 BoringSSL），支持 **TCP 明文（h2c）** 与 **SSL/TLS**（真实证书校验）两种传输。
- **`entry`**：演示 HAP，包含 9 个功能测试页（iOS 风格分组列表导航），服务器地址与传输方式在各页右上角「设置」中配置。
- **`grpc-server`**：Go 测试服务端，实现全部 11 个 RPC，支持明文 / TLS。

> **注意：** 本库仅提供 gRPC 客户端能力。`Server` / `ServerCredentials` 等服务端类型保留以便与上游共享代码编译，但未提供服务端实现；channelz / admin 服务、负载均衡器 / 解析器 / 证书提供者等上游纯 JS 扩展点亦不提供（它们由 gRPC C core 原生实现）。

### 架构说明

本库采用分层架构设计，自上而下分为两层：

```
┌──────────────────────────────────────────────────────┐
│              grpc 客户端层（ArkTS/TS）                 │
│  Unary RPC / Client Streaming / Server Streaming     │
│  / Bidirectional Streaming                           │
│  credentials / Metadata / CallOptions / streams      │
│  / interceptors / 日志（hilog）                       │
│  （由 turbo-trans-protobuf + gRPC 插件生成的客户端）   │
├──────────────────────────────────────────────────────┤
│                  Native 层（C/C++）                   │
│  gRPC C core 1.78.1（预编译静态库，含 BoringSSL）      │
│  libgrpc_napi.so（NAPI 薄桥接层）                      │
└──────────────────────────────────────────────────────┘
```

- **grpc 客户端层**：基于 ArkTS/TS 实现的 grpc-js 风格客户端门面，提供四种 RPC 通信模式、凭证管理、元数据、调用选项、流、拦截器与日志接口。
- **Native 层**：官方 gRPC C core 负责连接管理、HTTP/2 帧、流控、重试退避、TLS 与保活，通过 NAPI 薄桥接层（`libgrpc_napi.so`）向上层暴露能力。

原生层设计要点（稳定性）：

- 所有 batch 在 JS 线程发起（`grpc_call_start_batch` 非阻塞），同一 call 上的操作天然串行，其他线程不触碰 `grpc_call`。
- 单一完成线程 + 共享 completion queue 负责分发完成事件，不占用 libuv 线程池，任意数量的并发流都不会阻塞 JS 运行时。
- 每个进行中的操作持有 `Call` 的 `shared_ptr`，保证有 batch 在途时 `grpc_call` 不会被销毁。
- 核心代码不使用 `abort()` / `GPR_ASSERT`，失败以状态值或异常报告，由 NAPI 层转成 JS 错误。
- 连接状态监听使用 C core 的 `grpc_channel_watch_connectivity_state`（非轮询）。
- 接收路径：最终状态（`RECV_STATUS_ON_CLIENT`）在调用创建时即挂起，与按需单条拉取的 `RECV_MESSAGE` 并行，因此 deadline、服务端取消、传输失败在应用不读取时也能被感知；OK 状态在读取到流结束后才交付（与上游一致）。

## 效果展示

首页只列出 9 个测试页的入口（按「基础调用 / 异常处理 / 通道与并发」分组）。每个测试页的右上角有**设置**按钮，可在半模态弹窗中填写服务器地址（`host:port`）并切换 TCP 明文 / SSL/TLS，对所有测试页生效。页面结构为：导航栏 → 大标题与分组测试项（图标 + 标题 + 副标题）→ 固定在底部的控制台（按时间逐行显示，✓ 绿色、✗ 红色，可清空）。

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

每个测试页都是自包含的：创建客户端（读取服务器地址、选择 `createInsecure()` / `createSsl()`、加载服务端证书）、发起调用、处理事件与错误的全部代码都写在页面文件中（客户端创建见各页的 `createClient()`），单独阅读一个页面即可看到完整的功能实现。

## 下载安装

演示工程通过本地模块依赖引用库，在模块的 `oh-package.json5` 中声明：

```json5
{
  "dependencies": {
    "@ohos/grpc": "file:../library",
    "@hadss/turbo-trans-protobuf": "1.0.0-rc.3"
  }
}
```

> **说明：** `@hadss/turbo-trans-protobuf` 是生成的消息代码所依赖的序列化框架，必须在使用生成代码的模块中一并引入。

## 约束与限制

### 兼容性

- SDK：API 12（`compatibleSdkVersion` `5.0.0(12)`），`runtimeOS` `HarmonyOS`。
- ABI：仅 `arm64-v8a`（gRPC C core 预编译静态库只提供该架构）。
- 构建工具：hvigor `modelVersion` 6.1.1。
- 本仓库的构建验证基于上述版本完成；真机运行需要设备与服务器网络互通，且 hdc 可用。

### 权限要求

本库通过 HTTP/2 进行网络通信，需在 `module.json5` 中声明以下权限：

```json5
"requestPermissions": [
  {
    "name": "ohos.permission.INTERNET"
  }
]
```

### 功能范围

| 能力 | 支持情况 |
|------|---------|
| 一元 / 服务端流 / 客户端流 / 双向流 | 支持 |
| TCP 明文（h2c）/ SSL/TLS | 支持 |
| 调用凭证（CallCredentials）、客户端拦截器 | 支持（接口与上游一致） |
| 负载均衡、名称解析、重试、保活 | 由 gRPC C core 原生实现，通过 `grpc.*` 通道选项配置 |
| gRPC 服务端 | 不支持 |
| `grpc-node.*` 通道选项 | 忽略（仅存在于上游纯 JS 实现） |
| `load` / `loadObject` | 与上游一致，调用即抛错；请使用生成的代码 + `loadPackageDefinition` |

## 使用示例

以下示例展示了通过 proto 生成的客户端，使用简单 RPC 调用远端服务的完整流程。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation'; // proto 生成的 ETS 文件

// 1. 创建客户端（TCP 明文）
const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure()
);

// 2. 构建请求对象
const request = new calculation.AddRequest({ num1: 1, num2: 2 });

// 3. 发起简单 RPC 调用，处理响应或错误
client.Add(request, (err: grpc.ServiceError | null, response?: calculation.AddResponse) => {
  if (err) {
    console.error('Add error:', err.code, err.details);
    return;
  }
  console.info('Add response:', response?.result);
});
```

## 使用说明

本库使用 [@hadss/turbo-trans-protobuf](https://gitcode.com/openharmony-sig/turbo_trans) 序列化框架，通过 `protoc-gen-ArkTS` + gRPC 插件在构建期自动生成 ArkTS 消息代码与 grpc-node 风格的客户端类，无需手动修改。

### 代码生成：turbo-trans-protobuf + gRPC 插件

构建期自动生成，无需手工维护序列化代码：

1. **放置 proto 文件**：放入模块的 `turbo-trans-protobuf-generated/` 目录（本仓库为 `entry/src/main/ets/turbo-trans-protobuf-generated/calculation.proto`，11 个 RPC 覆盖四种模式，其中 `NotImplemented` 在服务端故意不实现，用于演示 `UNIMPLEMENTED`）。

2. **安装依赖**：`ohpm install @hadss/turbo-trans-protobuf`，并在 `hvigor/hvigor-config.json5` 中声明编译插件：

    ```json5
    {
      "modelVersion": "6.1.1",
      "dependencies": {
        "@hadss/turbo-trans-protobuf-plugin": "1.0.0-rc.4"
      }
    }
    ```

3. **放置 gRPC 插件二进制**：根据开发平台，从本仓库的 `tools/protoc-gen-ArkTS/` 目录取用对应文件，放入工程的 `.hvigor/cache/protoc-gen-ArkTS/` 目录：

    | 平台 | 文件名 |
    |------|--------|
    | Windows | `libprotoc_arkts_grpc.dll` |
    | Linux | `libprotoc_arkts_grpc.so` |
    | macOS | `libprotoc_arkts_grpc.dylib` |

    > **说明：** `protoc-gen-ArkTS` 目录由 TurboTransProtobuf 编译插件自动创建，无需手动新建。本仓库的根 `hvigorfile.ts` 会在构建前自动把 `tools/protoc-gen-ArkTS/` 中比缓存更新的二进制部署到该目录；插件源码位于 `turbo-trans-protobuf-GRPCPlugin/`，修改后按其 README 编译。

4. **在 `hvigorfile.ts` 中注册插件**：

    ```typescript
    import { appTasks } from '@ohos/hvigor-ohos-plugin';
    import { turboTransProtobufPlugin } from '@hadss/turbo-trans-protobuf-plugin'

    export default {
      system: appTasks, /* Built-in plugin of Hvigor. It cannot be modified. */
      plugins: [
        turboTransProtobufPlugin({
          saveDir: 'src/main/ets/turbo-trans-protobuf-generated',
          scanDir: ['src/main/ets/turbo-trans-protobuf-generated']
        }),
      ]
    }
    ```

    | 参数 | 类型 | 必填 | 说明 |
    |------|------|------|------|
    | saveDir | string | 是 | 生成代码（`.ets`）的输出目录，相对于模块目录 |
    | scanDir | string[] | 是 | 扫描 `.proto` 文件的目录列表，相对于模块目录 |

5. **编译生成代码**：执行工程编译，插件将自动生成 Protobuf 消息的序列化 / 反序列化代码，并在检测到 `libprotoc_arkts_grpc` 二进制后，为 proto 中的每个 `service` 生成 grpc-node 风格的客户端类，例如：

    ```typescript
    import { grpc as grpc_1, ServiceDefinition } from '@ohos/grpc';
    // ...
    const _CalculationServiceClientBase = grpc_1.makeGenericClientConstructor(
      _CalculationServiceServiceDef, 'CalculationService', undefined);
    export class CalculationServiceClient extends _CalculationServiceClientBase { /* ... */ }
    ```

生成客户端的规则：

- 每个 RPC 同时以 proto 中的方法名和其小驼峰别名生成（与 grpc-node 一致，别名规则同 `lodash.camelcase`），例如 `Add` / `add`、`ListHistory` / `listHistory`；两者调用同一个方法。
- 一个 proto 文件里可以定义多个 service，每个 service 生成各自的客户端类。
- 请求消息既可以是生成的消息类实例（如 `new calculation.AddRequest({ num1: 1 })`），也可以是对应接口的普通对象（如 `{ num1: 1 }`）。

修改 proto 后重新构建即可同步生成代码；测试服务端的 Go 代码用 protoc 重新生成：

```bash
cd grpc-server
protoc -I=pb --go_out=pb --go-grpc_out=pb pb/calculation.proto
```

### 运行演示工程

1. 启动测试服务端（`grpc-server/`）：

    ```bash
    cd grpc-server

    # TCP 明文，监听 0.0.0.0:8088
    go run .

    # SSL/TLS：先生成自签证书（一次），再以 TLS 模式启动
    go run ./cmd/gencert        # 生成 certs/server.crt + server.key
    go run . -tls

    # 冒烟测试：验证全部 RPC（四种调用模式）
    go run ./cmd/smoketest            # 明文
    go run ./cmd/smoketest -tls       # TLS（真实证书校验）
    ```

    证书 SAN 含 `localhost / 127.0.0.1 / 192.168.43.4`（可用 `-ip` 追加）。`certs/server.crt` 已复制到应用资源 `entry/src/main/resources/rawfile/grpc_server_cert.pem`；更换服务端 IP 后请重新生成证书并同步该文件。

2. 在演示应用任一测试页右上角「设置」中填写服务器地址（默认 `192.168.137.1:8088`）并选择传输方式。

3. 构建应用：

    ```bash
    devecocli build                   # 或在 DevEco Studio 中构建
    devecocli build --build-mode release
    ```

### 简单 RPC（Unary RPC）

适用于客户端发送单个请求、服务端返回单个响应的场景。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure()
);

// 1. 最简形式：(request, callback)
client.Add(new calculation.AddRequest({ num1: 10, num2: 32 }),
  (err: grpc.ServiceError | null, response?: calculation.AddResponse) => {
    if (err) {
      console.error('Add error:', err.code, err.details);
      return;
    }
    console.info('Add result:', response?.result);
  });

// 2. 携带 Metadata 与 CallOptions：(request, metadata, options, callback)
const md = new grpc.Metadata();
md.set('x-request-id', 'req-1');
const opts: grpc.CallOptions = { deadline: Date.now() + 2000 };
client.Subtract(new calculation.SubtractRequest({ num1: 42, num2: 7 }), md, opts,
  (err: grpc.ServiceError | null, response?: calculation.SubtractResponse) => {
    console.info('Subtract result:', response?.result);
  });
```

> **注意：** 一元调用的 `callback` 为必填参数，结果只通过回调返回；`metadata` 与 `options` 可以只传其中一个，顺序为 `(request, metadata?, options?, callback)`。

### 服务器流式 RPC（Server Streaming RPC）

适用于客户端发送单个请求、服务端持续返回多条响应的场景。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure()
);

// 流动模式：注册 'data' 监听后消息自动推送
const fib = client.Fibonacci(new calculation.FibonacciRequest({ count: 10 }));
fib.on('metadata', (md: grpc.Metadata) => {
  console.info('Response headers:', md.getMap());
});
fib.on('data', (msg: calculation.NumberResponse) => {
  console.info('fib:', msg.value);
});
fib.on('status', (st: grpc.StatusObject) => {
  console.info('Status:', st.code, st.details); // st.metadata 为 trailer
});
fib.on('error', (err: grpc.ServiceError) => {
  console.error('Stream error:', err.code, err.details);
});
fib.on('end', () => {
  console.info('Stream ended.');
});
```

暂停模式下用 `read()` 主动拉取：

```typescript
const call = client.Fibonacci(new calculation.FibonacciRequest({ count: 5 }));
const pull = (): void => {
  const msg = call.read();
  if (msg === null) {
    setTimeout(pull, 100); // 暂无数据，稍后重试
  } else {
    console.info('read():', msg.value);
    setTimeout(pull, 0);
  }
};
pull();
```

### 客户端流式 RPC（Client Streaming RPC）

适用于客户端持续发送多条消息、服务端返回单个响应的场景。结果只通过回调返回。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure()
);

const sum = client.Sum((err: grpc.ServiceError | null, response?: calculation.SumResponse) => {
  if (err) {
    console.error('Sum error:', err.code, err.details);
    return;
  }
  console.info('Sum:', response?.total, 'count:', response?.count);
});

sum.write(new calculation.NumberRequest({ value: 1 }));
sum.write(new calculation.NumberRequest({ value: 2 }), (err?: Error) => {
  console.info('message flushed'); // 该条消息已交给传输层
});
sum.on('finish', () => {
  console.info('all messages sent, write side closed');
});
sum.end(); // 半关闭：通知服务端发送完毕
```

### 双向流式 RPC（Bidirectional Streaming RPC）

适用于客户端和服务端同时进行持续读写的场景。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure()
);

const rt = client.RealtimeCalculate();
rt.on('data', (msg: calculation.CalculateResponse) => {
  console.info('result:', msg.request_id, msg.result);
});
rt.on('error', (err: grpc.ServiceError) => {
  console.error('Stream error:', err.code, err.details);
});
rt.on('end', () => {
  console.info('Stream ended.');
});

rt.write(new calculation.CalculateRequest({ expression: '3 + 5', request_id: 'r1' }));
rt.end();
```

### SSL/TLS

TLS 通道始终校验服务端证书。对接自签名服务端时，需将其证书 PEM 作为 `rootCerts` 传入；证书 SAN 中不含服务端 IP 时，用通道选项 `'grpc.ssl_target_name_override'` 覆盖校验主机名。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';
import { resourceManager } from '@kit.LocalizationKit';
import buffer from '@ohos.buffer';

// 服务端证书 PEM（PEM 内容的 Buffer）
const serverCert: buffer.Buffer = buffer.from('-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----\n', 'utf8');

const options: grpc.ClientOptions = { 'grpc.ssl_target_name_override': 'localhost' };
const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createSsl(serverCert),
  options
);
```

需要双向认证（mTLS）时，同时传入客户端私钥与证书链：

```typescript
const clientKey: buffer.Buffer = buffer.from('-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n', 'utf8');
const clientCrt: buffer.Buffer = buffer.from('-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----\n', 'utf8');

// 参数序与上游一致：(rootCerts, privateKey, certChain, verifyOptions?)
const clientCredentials = grpc.credentials.createSsl(serverCert, clientKey, clientCrt);
```

> **注意：** `privateKey` 与 `certChain` 必须同时提供，只传 `privateKey` 会抛错。`rejectUnauthorized: false` 与 `checkServerIdentity` 不支持（C core 自行完成主机名校验），传入即抛错。

### 调用凭证（CallCredentials）

CallCredentials 为每次调用附加元数据（如 token），通过 `CallOptions.credentials` 传入，或与 ChannelCredentials 组合后用于整个客户端。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

// 每次调用时生成 authorization 头
const callCreds: grpc.CallCredentials = grpc.credentials.createFromMetadataGenerator(
  (options, cb) => {
    const md = new grpc.Metadata();
    md.set('authorization', 'Bearer demo-token');
    cb(null, md);
  });

// 方式一：调用级
const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure()
);
const opts: grpc.CallOptions = { credentials: callCreds };
client.Add(new calculation.AddRequest({ num1: 1, num2: 2 }), opts,
  (err: grpc.ServiceError | null, response?: calculation.AddResponse) => {
    console.info('result:', response?.result);
  });

// 方式二：与 TLS 通道凭证组合，对该客户端的所有调用生效
const channelCreds = grpc.credentials.combineChannelCredentials(
  grpc.credentials.createSsl(serverCert), callCreds);
const tlsClient = new calculation.CalculationServiceClient('192.168.1.100:8088', channelCreds);
```

> **注意：** `createInsecure()` 创建的通道凭证不能与 CallCredentials 组合（`compose` 抛错 `Cannot compose insecure credentials`），调用级凭证请通过 `CallOptions.credentials` 传入。

### 客户端拦截器

拦截器可以在发送前修改 metadata / 消息，在接收时监听 metadata / 消息 / 状态，接口与上游 `@grpc/grpc-js` 一致。拦截器可作用于整个客户端（`ClientOptions.interceptors`）或单次调用（`CallOptions.interceptors`）。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

// 1. 请求侧：发送前追加 metadata
const requester: grpc.Requester = {
  start: (metadata: grpc.Metadata, listener: grpc.InterceptingListener,
    next: (metadata: grpc.Metadata, listener: grpc.InterceptingListener) => void): void => {
    metadata.add('x-client', 'ohos-demo');
    next(metadata, listener);
  }
};

// 2. 响应侧：记录收到的状态
const listener: grpc.Listener = {
  onReceiveStatus: (status: grpc.StatusObject, next: (status: grpc.StatusObject) => void): void => {
    console.info('interceptor status:', status.code);
    next(status);
  }
};

// 3. 组装拦截器
const interceptor: grpc.Interceptor = (options: grpc.InterceptorOptions,
  nextCall: grpc.NextCall): grpc.InterceptingCall => {
  return new grpc.InterceptingCall(nextCall(options), requester);
};

// 4. 作用于整个客户端
const clientOpts: grpc.ClientOptions = { interceptors: [interceptor] };
const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088', grpc.credentials.createInsecure(), clientOpts);

// 5. 仅作用于单次调用
const callOpts: grpc.CallOptions = { interceptors: [interceptor] };
client.Add(new calculation.AddRequest({ num1: 1, num2: 2 }), callOpts,
  (err: grpc.ServiceError | null, response?: calculation.AddResponse) => {
    console.info('result:', response?.result);
  });
```

按方法选择拦截器时使用 `InterceptorProvider`：

```typescript
const provider: grpc.InterceptorProvider = (method: Object): grpc.Interceptor => interceptor;
const providerOpts: grpc.ClientOptions = { interceptor_providers: [provider] };
const c2 = new calculation.CalculationServiceClient(
  '192.168.1.100:8088', grpc.credentials.createInsecure(), providerOpts);
```

> **注意：** `interceptors` 与 `interceptor_providers` 不能同时传入（客户端构造或单次调用），否则抛错 `Both interceptors and interceptor_providers were passed as options ... Only one of these is allowed.`。

### 通道与连接状态

每个客户端内部持有一个 Channel，同一客户端上的所有 RPC 自动复用该通道（一条连接）。可通过 `getClientChannel()` 取出通道查询状态：

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088', grpc.credentials.createInsecure());

const channel: grpc.Channel = grpc.getClientChannel(client);
console.info('target:', channel.getTarget()); // '192.168.1.100:8088'

// 触发连接并查询当前状态
const state: grpc.connectivityState = channel.getConnectivityState(true);
console.info('state:', state);

// 监听状态变化（deadline 为绝对时间）
channel.watchConnectivityState(state, Date.now() + 3000, (err?: Error) => {
  console.info('state changed:', channel.getConnectivityState(false), err?.message);
});

// 等待通道就绪（等价于 client.waitForReady）
grpc.waitForClientReady(client, Date.now() + 3000, (err?: Error) => {
  if (err) {
    console.error('not ready:', err.message); // 'Failed to connect before the deadline'
    return;
  }
  console.info('channel ready');
});

// 关闭客户端（关闭通道；之后的调用报 'Channel has been shut down'）
grpc.closeClient(client);
```

### 大数据传输

消息分帧与重组由 gRPC C core 原生处理。接收消息默认上限为 4 MB（发送默认不限），超过时调用以 `RESOURCE_EXHAUSTED` 失败，可通过通道选项调大：

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const options: grpc.ClientOptions = {
  'grpc.max_receive_message_length': 16 * 1024 * 1024, // 允许接收最大 16 MB 的响应
  'grpc.max_send_message_length': 16 * 1024 * 1024
};
const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure(),
  options
);
```

### 多 RPC 复用同一条连接

连接复用由 gRPC C core 管理：同一客户端（通道）上的所有 RPC 自动共享一条连接，无需手动池化。不同地址 / 凭证 / 通道选项的客户端各自持有独立通道。

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088', grpc.credentials.createInsecure());
const request = new calculation.AddRequest({ num1: 1, num2: 2 });

// 同一客户端上的并发调用自动复用一条连接
for (let i = 0; i < 10; i++) {
  client.Add(request, (err: grpc.ServiceError | null, response?: calculation.AddResponse) => {
    console.info('result:', response?.result);
  });
}
```

### 错误格式

错误格式与上游 `@grpc/grpc-js` 一致：回调的 `err` 与流的 `'error'` 事件均为 `ServiceError`，携带真实的 gRPC `code` / `details` / `metadata`（trailer），`message` 形如 `14 UNAVAILABLE: connection refused`。不存在私有状态码，连接断开统一上报标准 `UNAVAILABLE(14)`。

### 源码依赖编译

若需通过源码方式集成（非 ohpm 包），请按以下步骤操作：

1. 克隆源码并拉取大文件（预编译静态库由 Git LFS 管理）：

    ```bash
    git clone https://github.com/harmony-lib/grpc-openharmony.git
    cd grpc-openharmony
    git lfs pull
    ```

2. 将 `library` 模块复制到目标工程，并在使用方模块的 `oh-package.json5` 中添加 `"@ohos/grpc": "file:../library"`。

3. 原生依赖已随仓库内置，无需编译第三方库：gRPC C core 预编译静态库与头文件位于 `library/src/main/cpp/thirdparty/grpc`。

4. 按上文「代码生成」章节配置 turbo-trans-protobuf 与 gRPC 插件，然后编译工程。

## 接口说明

> **注意：** 四种 RPC 由 proto 生成的客户端类的方法发起，生成客户端继承自 `grpc.Client`；请结合使用示例使用。

### grpc 客户端 API

| 名称 | 描述 | 类型 | 参数 | 返回值 | OpenHarmony 平台支持 |
|------|------|------|------|--------|---------------------|
| makeGenericClientConstructor（makeClientConstructor） | 根据 proto 服务定义构造 grpc 客户端类（生成代码的基类） | 方法 | `methods: ServiceDefinition, serviceName: string, classOptions?: {}` | `ServiceClientConstructor` | 是 |
| Client | 客户端基类，构造时创建 Channel | 类 | `address: string, credentials: ChannelCredentials, options?: ClientOptions` | `Client` | 是 |
| 一元方法 | 发起简单 RPC 调用 | 方法 | `(request, callback)` / `(request, metadata, callback)` / `(request, options, callback)` / `(request, metadata, options, callback)` | `ClientUnaryCall` | 是 |
| 服务端流方法 | 构造服务器流式 RPC | 方法 | `(request, options?)` / `(request, metadata, options?)` | `ClientReadableStream<R>` | 是 |
| 客户端流方法 | 构造客户端流式 RPC | 方法 | `(callback)` / `(metadata, callback)` / `(options, callback)` / `(metadata, options, callback)` | `ClientWritableStream<P>` | 是 |
| 双向流方法 | 构造双向流式 RPC | 方法 | `(options?)` / `(metadata, options?)` | `ClientDuplexStream<P, R>` | 是 |
| credentials.createSsl | 创建 SSL/TLS 通道凭证 | 方法 | `rootCerts?: Buffer \| null, privateKey?: Buffer \| null, certChain?: Buffer \| null, verifyOptions?: VerifyOptions` | `ChannelCredentials` | 是 |
| credentials.createInsecure | 创建明文（h2c）通信凭证 | 方法 | 无 | `ChannelCredentials` | 是 |
| Metadata | grpc 元数据类 | 类 | `options?: MetadataOptions` | `Metadata` | 是 |
| loadPackageDefinition | 加载 proto 包定义，返回服务客户端构造器映射 | 方法 | `packageDef: PackageDefinition` | `GrpcObject` | 是 |

#### Client 类

| 方法 | 参数 | 返回值 | 描述 |
|------|------|--------|------|
| constructor | `address: string, credentials: ChannelCredentials, options?: ClientOptions` | `Client` | 创建客户端并建立通道。`address` 为 `host:port`（可带 `dns:` / `ipv4:` / `ipv6:` 前缀）；`credentials` 为 `createInsecure()` / `createSsl(...)` 的返回值；`options` 见 [ClientOptions](#clientoptions) |
| close | 无 | `void` | 关闭客户端及其通道。进行中的调用以 `CANCELLED` 结束，之后的调用报 `Channel has been shut down` |
| getChannel | 无 | `Channel` | 返回客户端内部的通道对象 |
| waitForReady | `deadline: Date \| number, callback: (error?: Error) => void` | `void` | 等待通道进入 `READY`；超时回调 `Failed to connect before the deadline`，通道已关闭回调 `The channel has been closed` |
| makeUnaryRequest | 见 [四种底层调用方法](#四种底层调用方法) | `ClientUnaryCall` | 一元调用的底层实现，生成代码的方法最终调用它 |
| makeClientStreamRequest | 见 [四种底层调用方法](#四种底层调用方法) | `ClientWritableStream<RequestType>` | 客户端流调用的底层实现 |
| makeServerStreamRequest | 见 [四种底层调用方法](#四种底层调用方法) | `ClientReadableStream<ResponseType>` | 服务端流调用的底层实现 |
| makeBidiStreamRequest | 见 [四种底层调用方法](#四种底层调用方法) | `ClientDuplexStream<RequestType, ResponseType>` | 双向流调用的底层实现 |

#### 四种底层调用方法

| 方法 | 参数 |
|------|------|
| makeUnaryRequest | `method: string, serialize: Serialize<RequestType>, deserialize: Deserialize<ResponseType>, argument: RequestType, callback: UnaryCallback<ResponseType>`，或 `argument, metadata: Metadata, callback`，或 `argument, options: CallOptions, callback`，或 `argument, metadata, options, callback` |
| makeClientStreamRequest | `method, serialize, deserialize, callback`，或追加 `metadata` / `options`（顺序为 `metadata, options, callback`） |
| makeServerStreamRequest | `method, serialize, deserialize, argument`，或 `argument, metadata`，或 `argument, options`，或 `argument, metadata, options` |
| makeBidiStreamRequest | `method, serialize, deserialize`，或追加 `metadata` / `options`（顺序为 `metadata, options`） |

> **说明：** `method` 为全路径方法名（如 `/calculation.CalculationService/Add`）；`serialize` / `deserialize` 由生成代码提供。

#### 调用对象与流的方法

所有调用对象共有的成员（`ClientUnaryCall` / `ClientReadableStream` / `ClientWritableStream` / `ClientDuplexStream`）：

| 方法 / 事件 | 参数 | 返回值 | 描述 |
|------|------|--------|------|
| cancel | 无 | `void` | 取消调用（服务端同样收到 `CANCELLED(1)`）；调用结束后再调用无效果 |
| getPeer | 无 | `string` | 返回本次调用的目标地址（即客户端的 `address`）；调用尚未建立时为 `'unknown'` |
| getAuthContext | 无 | `AuthContext \| null` | 返回调用的认证上下文；TLS 通道上为 `{ transportSecurityType: 'ssl' }`（证书本身不解析），最终状态到达后始终可用 |
| `'status'` 事件 | `StatusObject` | - | 收到最终状态（`code` / `details` / `metadata`），一元调用同样触发 |
| `'metadata'` 事件 | `Metadata` | - | 收到响应头（客户端流调用同样触发） |

只读流（`ClientReadableStream<R>`，双向流同样具备）：

| 方法 / 事件 | 参数 | 返回值 | 描述 |
|------|------|--------|------|
| on / once / prependListener | `event: string, listener: (...args) => void` | `this` | 注册事件监听器（`once` 触发一次后自动移除，`prependListener` 插到最前） |
| off / removeListener / removeAllListeners | `event: string, listener?` | `this` | 移除指定（或该事件全部）监听器 |
| read | `size?: number`（忽略） | `R \| null` | 暂停模式下主动读取一条消息；暂无数据时返回 `null` |
| pause / resume | 无 | `this` | 暂停 / 恢复从网络拉取消息 |
| isPaused | 无 | `boolean` | 是否处于暂停模式 |
| destroy | `error?: Error` | `this` | 销毁流（等同 `cancel()`），触发 `'close'` |
| `'data'` 事件 | `R` | - | 收到一条响应消息；首次注册即进入流动模式 |
| `'error'` 事件 | `ServiceError` | - | 调用以非 `OK` 状态结束时触发 |
| `'end'` 事件 | 无 | - | 正常读取到流结尾；仅在流被消费（注册了 `'data'` 或调用过 `read()`）后触发 |
| `'close'` 事件 | 无 | - | 流关闭（`'end'` 之后或 `destroy()` 之后） |

可写流（`ClientWritableStream<P>`，双向流同样具备）：

| 方法 / 事件 | 参数 | 返回值 | 描述 |
|------|------|--------|------|
| write | `chunk: P, flags?: number \| string, callback?: (error?: Error) => void` | `boolean` | 发送一条消息。`flags` 为 gRPC 写标志（`1` 缓冲提示、`2` 不压缩、`4` 直写）；`callback` 在消息交给传输层后调用。排队超过 16 条时返回 `false`，之后触发 `'drain'` |
| end | `chunk?: P \| callback, callback?: (error?) => void` | `this` | 半关闭：按序发送队列中的消息后关闭写端；可附带最后一条消息 |
| destroy | `error?: Error` | `this` | 销毁流（等同 `cancel()`），触发 `'close'` |
| `'finish'` 事件 | 无 | - | 写端关闭完成且全部消息已刷新 |
| `'drain'` 事件 | 无 | - | 写队列从满回落，可继续 `write()` |

> **注意：** 客户端流调用的响应只通过回调返回，流对象上只触发 `'metadata'` / `'status'` / `'finish'` / `'drain'` / `'close'` 事件。服务端流 / 双向流的事件顺序为 `metadata → data... → status → end → close`；出错时为 `metadata? → error → close`。

#### ClientOptions

构造客户端时的配置，`Partial<ChannelOptions> &` 以下成员。`grpc.*` 通道选项见 [ChannelOptions](#channeloptions)。

| 成员名称 | 类型 | 必填 | 描述 |
|---|---|---|---|
| `'grpc.*'` 选项 | `string \| number` | 否 | 通道选项，按名称透传给 gRPC C core |
| channelOverride | `Channel` | 否 | 使用已有的通道对象代替新建通道 |
| channelFactoryOverride | `(address: string, credentials: ChannelCredentials, options: ClientOptions) => Channel` | 否 | 自定义通道工厂 |
| interceptors | `Interceptor[]` | 否 | 作用于该客户端所有调用的拦截器 |
| interceptor_providers | `InterceptorProvider[]` | 否 | 按方法返回拦截器的提供者；不能与 `interceptors` 同时传入 |
| callInvocationTransformer | `CallInvocationTransformer` | 否 | 调用前改写 `CallProperties`（`argument` / `metadata` / `callOptions` 等）的变换函数 |

> **注意：** ArkTS 要求对象字面量有明确的类型，请先赋给 `grpc.ClientOptions` 类型的变量再传入构造函数（见上文示例）。

#### ChannelOptions

通道选项通过名称透传给 gRPC C core：只有以 `grpc.` 开头、值为字符串或整数的键会生效，C core 忽略未知的名称；`grpc-node.*` 选项仅存在于上游纯 JS 实现，此处忽略。

| 选项 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| grpc.ssl_target_name_override | string | - | 覆盖 TLS 证书校验所用主机名（自签证书 SAN 不含服务端 IP 时使用） |
| grpc.default_authority | string | 目标地址的 host | HTTP/2 `:authority` 头 |
| grpc.primary_user_agent | string | `grpc-node/...` | 请求 `user-agent` 的前半部分 |
| grpc.secondary_user_agent | string | - | 追加到 `user-agent` 末尾 |
| grpc.max_send_message_length | number（字节） | -1（不限） | 单条发送消息上限，超过时以 `RESOURCE_EXHAUSTED` 失败 |
| grpc.max_receive_message_length | number（字节） | 4194304（4 MB） | 单条接收消息上限，超过时以 `RESOURCE_EXHAUSTED` 失败 |
| grpc.keepalive_time_ms | number（毫秒） | - | 无数据传输时发送 HTTP/2 ping 的间隔 |
| grpc.keepalive_timeout_ms | number（毫秒） | - | ping 应答超时，超时后判定连接不可用 |
| grpc.keepalive_permit_without_calls | number（0/1） | 0 | 没有活跃调用时是否允许发送 ping |
| grpc.max_concurrent_streams | number | - | 单条连接允许的最大并发流数量 |
| grpc.initial_reconnect_backoff_ms | number（毫秒） | - | 首次重连退避时间 |
| grpc.max_reconnect_backoff_ms | number（毫秒） | - | 重连退避上限 |
| grpc.max_connection_age_ms | number（毫秒） | - | 连接最大存活时间，到期后平滑关闭 |
| grpc.max_connection_age_grace_ms | number（毫秒） | - | 连接到期后的宽限时间，超过后强制关闭 |
| grpc.max_connection_idle_ms | number（毫秒） | - | 空闲连接保活时间 |
| grpc.client_idle_timeout_ms | number（毫秒） | - | 通道空闲多久后关闭 |
| grpc.service_config | string（JSON） | - | 服务配置 JSON（负载均衡策略、方法配置、重试策略等），优先于名称解析结果 |
| grpc.service_config_disable_resolution | number（0/1） | 0 | 禁止从名称解析获取服务配置 |
| grpc.enable_retries | number（0/1） | - | 是否启用重试 / 对冲 |
| grpc.retry_buffer_size | number（字节） | - | 重试缓冲区总量上限 |
| grpc.per_rpc_retry_buffer_size | number（字节） | - | 单次调用可使用的重试缓冲上限 |
| grpc.default_compression_algorithm | number | 0（identity） | 默认压缩算法：`0` identity、`1` deflate、`2` gzip（即 `grpc.compressionAlgorithms`） |
| grpc.dns_min_time_between_resolutions_ms | number（毫秒） | - | 两次 DNS 解析之间的最小间隔 |
| grpc.enable_http_proxy | number（0/1） | - | 是否允许通过 HTTP 代理建立连接 |
| grpc.http_proxy | string | - | HTTP 代理地址 |
| grpc.use_local_subchannel_pool | number（0/1） | - | 是否为每个通道使用独立的子通道池 |
| grpc.enable_channelz | number（0/1） | - | 是否启用 channelz 统计（仅 C core 内部计数，本库不提供 channelz 服务） |

> **说明：** `grpc-node.*` 选项（如 `grpc-node.max_reconnect_backoff_ms`）在此处被忽略；上表未列出的 `grpc.*` 整数 / 字符串选项同样会按名称透传，是否生效取决于 C core。

#### CallOptions

单次 RPC 调用的配置参数，用于控制本次请求的行为。

| 成员名称 | 类型 | 必填 | 描述 |
|---|---|---|---|
| deadline | `Deadline`（`Date` 或毫秒时间戳） | 否 | 调用截止时间：绝对时间（`Date` 或与 `Date.now()` 同基准的毫秒数），到期未完成以 `DEADLINE_EXCEEDED` 结束；未设置时不超时 |
| credentials | `CallCredentials` | 否 | 调用级凭证，为本次调用附加元数据 |
| interceptors | `Interceptor[]` | 否 | 仅作用于本次调用的拦截器 |
| interceptor_providers | `InterceptorProvider[]` | 否 | 仅作用于本次调用的拦截器提供者；不能与 `interceptors` 同时传入 |
| host | `string` | 否 | 调用的目标主机名，通过 `InterceptorOptions.host` 提供给拦截器；不改变实际连接地址 |
| parent | 服务端调用对象 | 否 | 父调用（仅拦截器可见；本库无服务端实现，客户端不使用） |
| propagate_flags | `number` | 否 | 从父调用传播的上下文标志位（`grpc.propagate` 的按位组合，仅拦截器可见） |

> **注意：** `deadline` 是绝对时间，不是相对时长：`{ deadline: 1000 }` 表示 1970 年起 1 秒的时间点，调用会立即以 `DEADLINE_EXCEEDED` 失败。请传入 `Date.now() + 1000` 或 `new Date(Date.now() + 1000)`。```typescript
const opts: grpc.CallOptions = { deadline: Date.now() + 1000 }; // 1 秒后超时
```

#### MetadataOptions

`new grpc.Metadata(options)` 的参数，随 Metadata 保存并可通过 `getOptions()` 读回。

| 成员名称 | 类型 | 必填 | 描述 |
|---|---|---|---|
| idempotentRequest | boolean | 否 | 标记请求幂等。默认 `false`。仅保存，不生效（上游 grpc-js 不读取，C core 1.78.1 已无对应标志） |
| waitForReady | boolean | 否 | 通道未就绪（如连接被拒、正在重连）时等待其就绪，直到 deadline 到期（`DEADLINE_EXCEEDED`），而不是立即以 `UNAVAILABLE` 失败。默认 `false` |
| cacheableRequest | boolean | 否 | 标记请求可缓存。默认 `false`。仅保存，不生效（上游 grpc-js 不读取，C core 1.78.1 已无对应标志） |
| corked | boolean | 否 | 标记初始元数据应延迟发送。默认 `false`。仅保存，不生效（同上） |

> **注意：** `idempotentRequest` 同样仅保存、不生效（上游 grpc-js 不读取，C core 1.78.1 已无对应标志）；这四个标志都可通过 `metadata.getOptions()` 读回，供拦截器使用。

等待通道就绪的示例：

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const mdOpts: grpc.MetadataOptions = { waitForReady: true };
const md = new grpc.Metadata(mdOpts);
const opts: grpc.CallOptions = { deadline: Date.now() + 5000 }; // 等待上限为 deadline
const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088', grpc.credentials.createInsecure());
client.Add(new calculation.AddRequest({ num1: 1, num2: 2 }), md, opts,
  (err: grpc.ServiceError | null, response?: calculation.AddResponse) => {
    console.info('result:', err?.code ?? response?.result);
  });
```

> **注意：** `waitForReady` 只对"暂时无法连接"生效（连接建立之前）；服务端已明确返回的错误（如 `UNIMPLEMENTED`）不会被重试或等待。服务配置（`grpc.service_config`）中的 `waitForReady` 默认值由 C core 处理，调用时显式设置以本标志为准。

#### Metadata 类

| 方法 | 参数 | 返回值 | 描述 |
|------|------|--------|------|
| constructor | `options?: MetadataOptions` | `Metadata` | 创建元数据 |
| set | `key: string, value: MetadataValue` | `void` | 设置键值，覆盖该键已有的全部值 |
| add | `key: string, value: MetadataValue` | `void` | 追加一个值（同一键可有多个值） |
| get | `key: string` | `MetadataValue[]` | 返回该键的全部值，不存在时返回 `[]` |
| remove | `key: string` | `void` | 删除该键 |
| getMap | 无 | `{ [key: string]: MetadataValue }` | 以对象形式返回全部键值（多值键取第一个） |
| clone | 无 | `Metadata` | 深拷贝 |
| setOptions / getOptions | `MetadataOptions` / 无 | `void` / `MetadataOptions` | 设置 / 读取 Metadata 选项 |
| toHttp2Headers | 无 | `OutgoingHttpHeaders` | 转换为 HTTP/2 头对象 |
| fromHttp2Headers（静态） | `headers: IncomingHttpHeaders` | `Metadata` | 从 HTTP/2 头对象创建 Metadata |
| setOpaque / getOpaque | `key: string, value` / `key: string` | `void` / 值 | 存取不随网络发送的附加数据 |

> **注意：** 键名会统一转为小写，只允许 `a-z`、`0-9`、`_`、`-`、`.` 和开头的一个 `:`；以 `-bin` 结尾的键必须传 `Buffer`（`@ohos.buffer`），普通键只接受可打印 ASCII 字符串；不合法时抛错。`grpc.credentials` 一节中的 `authorization` 等保留头请通过调用凭证传入。

#### credentials

| 名称 | 描述 | 类型 | 参数 | 返回值 | OpenHarmony 平台支持 |
|------|------|------|------|--------|---------------------|
| credentials.createInsecure | 创建明文（h2c）通信凭证 | 方法 | 无 | `ChannelCredentials` | 是 |
| credentials.createSsl | 创建 SSL/TLS 凭证（参数序对齐上游） | 方法 | `rootCerts?: Buffer \| null, privateKey?: Buffer \| null, certChain?: Buffer \| null, verifyOptions?: VerifyOptions` | `ChannelCredentials` | 是 |
| credentials.createFromSecureContext | 以 `SecureContext`（`ca` / `key` / `cert`）创建 SSL/TLS 凭证，等价于 `createSsl` | 方法 | `secureContext: SecureContext, verifyOptions?: VerifyOptions` | `ChannelCredentials` | 是 |
| credentials.createFromMetadataGenerator | 由元数据生成函数创建调用凭证 | 方法 | `metadataGenerator: CallMetadataGenerator` | `CallCredentials` | 是 |
| credentials.createFromGoogleCredential | 由 OAuth2 客户端对象创建调用凭证（接口与上游一致，需自行提供 `getRequestHeaders` / `getRequestMetadata` 的实现） | 方法 | `googleCredentials: OAuth2Client` | `CallCredentials` | 是 |
| credentials.createEmpty | 创建空的调用凭证 | 方法 | 无 | `CallCredentials` | 是 |
| credentials.combineChannelCredentials | 将通道凭证与若干调用凭证合并为一个通道凭证 | 方法 | `channelCredentials: ChannelCredentials, ...callCredentials: CallCredentials[]` | `ChannelCredentials` | 是 |
| credentials.combineCallCredentials | 将若干调用凭证合并为一个调用凭证 | 方法 | `first: CallCredentials, ...additional: CallCredentials[]` | `CallCredentials` | 是 |

`createSsl` 参数说明：

| 参数 | 类型 | 必填 | 描述 |
|------|------|------|------|
| rootCerts | `Buffer \| null` | 否 | 根证书 PEM 内容（可包含多张证书）；省略或 `null` 时由 C core 使用默认根证书。自签名服务端必须传入其证书 |
| privateKey | `Buffer \| null` | 否 | 客户端私钥 PEM 内容（双向认证）；必须与 `certChain` 同时提供 |
| certChain | `Buffer \| null` | 否 | 客户端证书链 PEM 内容（双向认证） |
| verifyOptions | `VerifyOptions` | 否 | 校验选项，见下表 |

| VerifyOptions 成员 | 类型 | 必填 | 描述 |
|------|------|------|------|
| checkServerIdentity | `(hostname: string, cert: PeerCertificate) => Error \| undefined` | 否 | 不支持：C core 自行校验证书与主机名，传入即抛错 |
| rejectUnauthorized | boolean | 否 | 不支持：C core 始终校验服务端证书，传入 `false` 即抛错 |

元数据生成函数签名：

| 参数 | 类型 | 描述 |
|------|------|------|
| options | `{ method_name: string, service_url: string }` | 当前调用的方法名与服务 URL |
| cb | `(err: Error \| null, metadata?: Metadata) => void` | 完成回调；传入要附加到请求头的 Metadata |

#### Channel 类

`grpc.getChannel()` / `grpc.getClientChannel()` 返回的对象（`ChannelImplementation`，以 `grpc.Channel` 导出）。

| 方法 | 参数 | 返回值 | 描述 |
|------|------|--------|------|
| close | 无 | `void` | 关闭通道；之后调用抛出 `Channel has been shut down` |
| getTarget | 无 | `string` | 返回创建通道时的目标地址 |
| getConnectivityState | `tryToConnect: boolean` | `ConnectivityState` | 返回当前连接状态；`tryToConnect` 为 `true` 时若处于 `IDLE` 则发起连接 |
| watchConnectivityState | `currentState: ConnectivityState, deadline: Date \| number, callback: (error?: Error) => void` | `void` | 监听状态变化：状态与 `currentState` 不同时回调；超过 `deadline` 仍未变化则回调错误对象 |
| getChannelzRef | 无 | `ChannelRef` | 返回 channelz 引用（仅用于与上游接口对齐，本库不提供 channelz 服务） |

#### 工具函数

| 名称 | 描述 | 类型 | 参数 | 返回值 | OpenHarmony 平台支持 |
|------|------|------|------|--------|---------------------|
| closeClient | 关闭客户端（等价于 `client.close()`） | 方法 | `client: Client` | `void` | 是 |
| waitForClientReady | 等待客户端通道就绪（等价于 `client.waitForReady()`） | 方法 | `client: Client, deadline: Date \| number, callback: (error?: Error) => void` | `void` | 是 |
| getClientChannel | 返回客户端内部的通道 | 方法 | `client: Client` | `Channel` | 是 |
| loadPackageDefinition | 把 `PackageDefinition`（服务名到 `ServiceDefinition` 的映射）转换为服务名到客户端构造器的对象 | 方法 | `packageDef: PackageDefinition` | `GrpcObject` | 是 |
| makeGenericClientConstructor（makeClientConstructor） | 由 `ServiceDefinition` 创建客户端基类 | 方法 | `methods: ServiceDefinition, serviceName: string, classOptions?: {}` | `ServiceClientConstructor` | 是 |
| load | 与上游一致，调用即抛错 | 方法 | `filename, format, options` | `never` | 是 |
| loadObject | 与上游一致，调用即抛错 | 方法 | `value, options` | `never` | 是 |
| setLogger | 设置日志输出对象 | 方法 | `logger: Partial<Console>` | `void` | 是 |
| setLogVerbosity | 设置日志输出级别 | 方法 | `verbosity: LogVerbosity` | `void` | 是 |

#### 拦截器类型

| 名称 | 描述 | 类型 |
|------|------|------|
| Interceptor | `(options: InterceptorOptions, nextCall: NextCall) => InterceptingCall`，拦截器本体 | 接口 |
| InterceptorProvider | `(methodDefinition) => Interceptor`，按方法定义返回拦截器（ArkTS 中参数请标注为 `Object`） | 接口 |
| InterceptorOptions | 传给拦截器的调用信息：`method_definition` 及展开的 `CallOptions`（`deadline` / `host` / `parent` / `propagate_flags` 等） | 接口 |
| NextCall | `(options: InterceptorOptions) => InterceptingCall`，创建下一层调用 | 接口 |
| InterceptingCall | 拦截调用对象，`new InterceptingCall(nextCall(options), requester?)`；实现 `start` / `sendMessage` / `sendMessageWithContext` / `startRead` / `halfClose` / `cancelWithStatus` / `getPeer` / `getAuthContext` | 类 |
| Requester | 请求侧钩子：`start(metadata, listener, next)`、`sendMessage(message, next)`、`halfClose(next)`、`cancel(next)`（全部可选） | 接口 |
| Listener | 响应侧钩子：`onReceiveMetadata`、`onReceiveMessage`、`onReceiveStatus`，形如 `(value, next) => void`（全部可选） | 接口 |
| InterceptingListener | `next` 传给请求侧 `start` 的监听器：`onReceiveMetadata(metadata)` / `onReceiveMessage(message)` / `onReceiveStatus(status)` | 接口 |
| ListenerBuilder / RequesterBuilder | 以 `withOnReceiveMetadata` / `withStart` 等链式方法构建 `Listener` / `Requester` 的工具类 | 类 |
| InterceptorConfigurationError | 同时传入 `interceptors` 与 `interceptor_providers` 时抛出的错误类型 | 类 |

#### experimental

| 名称 | 描述 | 类型 | 参数 | 返回值 |
|------|------|------|------|--------|
| experimental.log | 按级别输出一条日志 | 方法 | `severity: LogVerbosity, ...args` | `void` |
| experimental.trace | 输出指定 tracer 的跟踪日志 | 方法 | `severity: LogVerbosity, tracer: string, text: string` | `void` |
| experimental.CallStream | 调用流接口（拦截器内部使用），`Call` 的别名 | 接口 | - | - |
| experimental.StatusOr / statusOrFromValue / statusOrFromError | `StatusOr<T>` 表示"成功值或状态"：`statusOrFromValue(value)` 返回 `{ ok: true, value }`，`statusOrFromError(status)` 返回 `{ ok: false, error }` | 类型 / 方法 | `value: T` / `error: StatusObject` | `StatusOr<T>` |

### 日志与调试

本库日志基于 hilog 实现，默认输出到 hilog（domain `0x8691`，tag `ohos_grpc`），默认级别为 `ERROR`。可通过以下接口替换日志对象、调整级别。

| 方法 / 成员 | 参数 | 描述 |
|-----------|------|------|
| setLogger | `logger: Partial<Console>`（`error` / `info` / `debug` 方法） | 替换日志输出对象；只传需要的方法，其余沿用默认 |
| setLogVerbosity | `verbosity: LogVerbosity` | 设置输出级别：`DEBUG(0)` / `INFO(1)` / `ERROR(2)` / `NONE(3)` |
| logVerbosity | 枚举 | 日志级别常量 |
| experimental.log | `severity: LogVerbosity, ...args` | 按级别输出一条日志 |
| experimental.trace | `severity, tracer, text` | 输出 tracer 跟踪日志 |

```typescript
import { grpc } from '@ohos/grpc';

// 1. 开启 DEBUG 级别
grpc.setLogVerbosity(grpc.logVerbosity.DEBUG);

// 2. 将日志重定向到自定义输出（仅替换 error，其余保持默认 hilog 输出）
grpc.setLogger({
  error: (message?: Object): void => { console.error(`${message}`); }
});

// 3. 在自己的代码中使用库的日志通道
grpc.experimental.log(grpc.logVerbosity.INFO, 'grpc client initialized');
grpc.experimental.trace(grpc.logVerbosity.INFO, 'channel', 'connecting to server');
```

查看设备日志：

```bash
hdc shell hilog | grep ohos_grpc
```

### 事件系统

调用对象与流是 Node.js `EventEmitter` 风格的事件源：同一事件可注册多个监听器且全部触发。

| 方法 | 参数 | 描述 |
|------|------|------|
| on / addListener | `event: string, listener: (...args) => void` | 注册持久事件监听器 |
| once | `event: string, listener: (...args) => void` | 注册一次性事件监听器（触发后自动移除） |
| prependListener | `event: string, listener: (...args) => void` | 将监听器插到该事件监听队列的最前面 |
| off / removeListener | `event: string, listener: (...args) => void` | 移除指定监听器 |
| removeAllListeners | `event: string` | 移除该事件的全部监听器 |
| listenerCount | `event: string` | 返回该事件的监听器数量 |

| 事件 | 参数 | 触发时机 |
|------|------|---------|
| `'metadata'` | `Metadata` | 收到响应头 |
| `'data'` | 响应消息 | 收到一条响应消息（服务端流 / 双向流） |
| `'status'` | `StatusObject` | 收到最终状态 |
| `'error'` | `ServiceError` | 调用以非 `OK` 状态结束 |
| `'end'` | 无 | 正常读取到流结尾 |
| `'close'` | 无 | 流关闭 |
| `'finish'` | 无 | 写端关闭完成且全部写入已刷新（可写流） |
| `'drain'` | 无 | 写队列从满（16 条）回落（可写流） |

### TypeScript 类型定义

本库导出了丰富的 TypeScript 类型定义，便于在 ArkTS 项目中获得完整的类型提示和编译检查。

#### 核心类型

| 类型名 | 描述 |
|--------|------|
| `ChannelCredentials` | 通道级凭证（`createSsl` / `createInsecure`） |
| `CallCredentials` | 调用级凭证 |
| `VerifyOptions` | 凭证验证选项 |
| `ClientOptions` | 客户端构造选项 |
| `ChannelOptions` | 通道配置选项 |
| `CallOptions` | RPC 调用配置选项 |
| `MetadataOptions` | 元数据选项（`idempotentRequest`、`waitForReady`、`cacheableRequest`、`corked`） |
| `MetadataValue` | 元数据值类型（`string \| Buffer`） |
| `StatusObject` | 调用最终状态（`code` / `details` / `metadata`） |
| `ServiceError` | 携带 `code` / `details` / `metadata` 的错误类型 |
| `ClientUnaryCall` | 简单 RPC 调用句柄 |
| `ClientReadableStream` | 服务器流式调用句柄 |
| `ClientWritableStream` | 客户端流式调用句柄 |
| `ClientDuplexStream` | 双向流式调用句柄 |
| `Call` | 以上四种调用对象的联合类型 |
| `MethodDefinition` / `ServiceDefinition` / `ServerMethodDefinition` | proto 方法 / 服务定义 |
| `GrpcObject` / `ServiceClientConstructor` | `loadPackageDefinition` 的返回类型 / 服务客户端构造器类型 |
| `serialize` / `deserialize` | 消息序列化 / 反序列化函数类型 |
| `requestCallback` / `UnaryCallback` | 一元调用回调类型 `(err: ServiceError \| null, value?: R) => void` |
| `Deadline` | 调用截止时间类型（`Date \| number`） |
| `Interceptor` / `InterceptorProvider` / `Requester` / `Listener` / `InterceptingCall` / `ListenerBuilder` / `RequesterBuilder` | 客户端拦截器类型 |
| `Channel` / `ChannelInterface` | 通道对象类型 |
| `ServiceConfig` / `LoadBalancingConfig` / `MethodConfig` / `RetryPolicy` | 服务配置类型（解析 `grpc.service_config` 时使用） |
| `ServerUnaryCall` / `ServerReadableStream` / `ServerWritableStream` / `ServerDuplexStream` / `sendUnaryData` / `handleUnaryCall` 等 | 服务端类型与函数签名（仅为与上游类型对齐，未提供服务端实现） |

#### grpc 状态码

`grpc.status`，同时也是 `ServiceError.code` / `StatusObject.code` 的取值。

| 枚举值 | 数值 | 描述 |
|--------|------|------|
| `Status.OK` | 0 | 成功 |
| `Status.CANCELLED` | 1 | 调用被取消 |
| `Status.UNKNOWN` | 2 | 未知错误 |
| `Status.INVALID_ARGUMENT` | 3 | 无效参数 |
| `Status.DEADLINE_EXCEEDED` | 4 | 超时 |
| `Status.NOT_FOUND` | 5 | 未找到 |
| `Status.ALREADY_EXISTS` | 6 | 已存在 |
| `Status.PERMISSION_DENIED` | 7 | 权限不足 |
| `Status.RESOURCE_EXHAUSTED` | 8 | 资源耗尽 |
| `Status.FAILED_PRECONDITION` | 9 | 前置条件失败 |
| `Status.ABORTED` | 10 | 操作中止 |
| `Status.OUT_OF_RANGE` | 11 | 超出范围 |
| `Status.UNIMPLEMENTED` | 12 | 未实现 |
| `Status.INTERNAL` | 13 | 内部错误 |
| `Status.UNAVAILABLE` | 14 | 服务不可用 |
| `Status.DATA_LOSS` | 15 | 数据丢失 |
| `Status.UNAUTHENTICATED` | 16 | 未认证 |

#### 连接状态

`grpc.connectivityState`，`channel.getConnectivityState()` 的返回值。

| 枚举值 | 数值 | 描述 |
|--------|------|------|
| `ConnectivityState.IDLE` | 0 | 空闲，尚未连接 |
| `ConnectivityState.CONNECTING` | 1 | 正在连接 |
| `ConnectivityState.READY` | 2 | 已就绪，可以处理 RPC |
| `ConnectivityState.TRANSIENT_FAILURE` | 3 | 暂时失败（如连接被拒），将自动重试 |
| `ConnectivityState.SHUTDOWN` | 4 | 通道已关闭 |

#### 其它枚举

| 枚举 | 成员 | 描述 |
|------|------|------|
| `grpc.logVerbosity` | `DEBUG = 0`、`INFO = 1`、`ERROR = 2`、`NONE = 3` | 日志级别 |
| `grpc.compressionAlgorithms` | `identity = 0`、`deflate = 1`、`gzip = 2` | 压缩算法（对应 `grpc.default_compression_algorithm`） |
| `grpc.propagate` | `DEADLINE = 1`、`CENSUS_STATS_CONTEXT = 2`、`CENSUS_TRACING_CONTEXT = 4`、`CANCELLATION = 8`、`DEFAULTS` | 上下文传播标志位（仅拦截器可见，与上游类型对齐） |

### 错误处理进阶

在生产环境中，建议对 grpc 调用进行更完善的错误处理：

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure()
);
const request = new calculation.AddRequest({ num1: 1, num2: 2 });

client.Add(request, (err: grpc.ServiceError | null, response?: calculation.AddResponse) => {
  if (err) {
    // 根据状态码进行差异化处理
    switch (err.code) {
      case grpc.status.UNAVAILABLE:
        console.error('服务不可用，请检查网络或服务端状态');
        break;
      case grpc.status.DEADLINE_EXCEEDED:
        console.error('请求超时，请稍后重试');
        break;
      case grpc.status.UNAUTHENTICATED:
        console.error('认证失败，请检查凭证配置');
        break;
      default:
        console.error('RPC 调用失败:', err.code, err.details);
    }
    return;
  }
  console.info('Add response:', response?.result);
});
```

流式 RPC 的错误处理：

```typescript
import { grpc } from '@ohos/grpc';
import { calculation } from '../turbo-trans-protobuf-generated/calculation';

const client = new calculation.CalculationServiceClient(
  '192.168.1.100:8088',
  grpc.credentials.createInsecure()
);
const fib = client.Fibonacci(new calculation.FibonacciRequest({ count: 10 }));

fib.on('data', (msg: calculation.NumberResponse) => {
  console.info('Received data:', msg.value);
});
fib.on('error', (err: grpc.ServiceError) => {
  console.error('Stream error:', err.code, err.details);
  // 流错误后可进行重连或清理操作
});
fib.on('close', () => {
  console.info('Stream closed, cleanup resources.');
});
```

超时与取消：

```typescript
const opts: grpc.CallOptions = { deadline: Date.now() + 1000 }; // 1 秒后超时
const call = client.Fibonacci(new calculation.FibonacciRequest({ count: 50 }), opts);
call.on('error', (err: grpc.ServiceError) => {
  console.info('code:', err.code); // DEADLINE_EXCEEDED(4)
});
call.cancel(); // 主动取消：code 为 CANCELLED(1)
```

### 性能优化建议

1. **连接复用**：gRPC C core 自动将同一客户端上的所有 RPC 复用在一条连接上，为同一服务创建一个客户端并重复使用即可，无需手动池化。

2. **大数据传输**：消息分帧与重组由原生层处理。传输超过默认 4 MB 接收上限的消息时，通过通道选项调大 `'grpc.max_receive_message_length'` / `'grpc.max_send_message_length'`。

3. **流式背压**：只读 / 双向流未消费的消息最多缓冲 16 条，随后停止从网络拉取；`write()` 返回 `false` 表示写队列已满（16 条），应等待 `'drain'` 后再继续写入。

4. **流式通信**：对于大量数据传输场景，优先使用流式 RPC（Server Streaming 或 Bidirectional Streaming），避免单次请求 / 响应过大导致内存压力。

5. **连接超时**：在 `CallOptions` 中合理设置 `deadline`，避免因网络不稳定导致长时间阻塞；需要等待通道就绪时使用 `waitForReady()`。

6. **日志控制**：生产环境中保持默认日志级别 `ERROR`，减少日志 I/O 开销；开发调试时通过 `setLogVerbosity(grpc.logVerbosity.DEBUG)` 开启详细日志便于问题排查。

### API 完整索引

#### grpc 客户端 API

| API | 类型 | 简述 |
|-----|------|------|
| `Client` | 类 | 客户端基类（`close` / `getChannel` / `waitForReady` / `makeUnaryRequest` / `makeClientStreamRequest` / `makeServerStreamRequest` / `makeBidiStreamRequest`） |
| `makeGenericClientConstructor` / `makeClientConstructor` | 方法 | 根据 proto 服务定义构造 grpc 客户端类 |
| `loadPackageDefinition` | 方法 | 加载 proto 包定义 |
| `closeClient` | 方法 | 关闭客户端 |
| `waitForClientReady` | 方法 | 等待客户端通道就绪 |
| `getClientChannel` | 方法 | 获取客户端通道 |
| `credentials.createSsl` | 方法 | 创建 SSL/TLS 凭证 |
| `credentials.createFromSecureContext` | 方法 | 由 `SecureContext` 创建 SSL/TLS 凭证 |
| `credentials.createInsecure` | 方法 | 创建明文（h2c）通信凭证 |
| `credentials.createFromMetadataGenerator` | 方法 | 由元数据生成函数创建调用凭证 |
| `credentials.createFromGoogleCredential` | 方法 | 由 OAuth2 客户端创建调用凭证 |
| `credentials.createEmpty` | 方法 | 创建空调用凭证 |
| `credentials.combineChannelCredentials` | 方法 | 合并通道凭证与调用凭证 |
| `credentials.combineCallCredentials` | 方法 | 合并多个调用凭证 |
| `Metadata` | 类 | grpc 元数据 |
| `setLogger` / `setLogVerbosity` | 方法 | 日志设置 |
| `experimental` | 命名空间 | `log` / `trace` / `CallStream` / `StatusOr` / `statusOrFromValue` / `statusOrFromError` |
| `load` / `loadObject` | 方法 | 抛错桩（与上游一致） |

#### 类型与常量

| API | 类型 | 简述 |
|-----|------|------|
| `ClientOptions` | 接口 | 客户端构造配置 |
| `ChannelOptions` | 接口 | 通道配置选项 |
| `CallOptions` | 接口 | RPC 调用配置参数 |
| `MetadataOptions` / `MetadataValue` | 接口 | 元数据选项 / 值类型 |
| `StatusObject` / `ServiceError` | 接口 | 调用状态 / 错误类型 |
| `ClientUnaryCall` / `ClientReadableStream` / `ClientWritableStream` / `ClientDuplexStream` / `Call` | 类型 | 调用对象 |
| `Channel` / `ChannelInterface` | 类 / 接口 | 通道 |
| `Interceptor` / `InterceptorProvider` / `Requester` / `Listener` / `InterceptingListener` / `InterceptingCall` / `ListenerBuilder` / `RequesterBuilder` / `InterceptorConfigurationError` | 接口 / 类 | 客户端拦截器 |
| `StatusBuilder` | 类 | 构建 `Partial<StatusObject>`（`withCode` / `withDetails` / `withMetadata` / `build`） |
| `status` / `connectivityState` / `logVerbosity` / `compressionAlgorithms` / `propagate` | 枚举 | 状态码 / 连接状态 / 日志级别 / 压缩算法 / 传播标志 |

### 从 @grpc/grpc-js 迁移指南

本库基于 gRPC C core 实现，API 设计与 Node.js 版 `@grpc/grpc-js` 保持一致，但存在以下差异：

| 差异项 | @grpc/grpc-js | @ohos/grpc | 处理方式 |
|--------|---------------|------------|----------|
| 模块导入 | `import * as grpc from '@grpc/grpc-js'` | `import { grpc } from '@ohos/grpc'` | 修改导入语句 |
| proto 加载 | `@grpc/proto-loader` + `loadPackageDefinition` | `@hadss/turbo-trans-protobuf` + gRPC 插件在构建期生成客户端类 | 改用生成的 `XxxClient` |
| Buffer 类型 | Node.js `Buffer` | `@ohos.buffer` 的 `Buffer` | `import buffer from '@ohos.buffer'`，使用 `buffer.from(...)` |
| 对象字面量 | 可直接内联 | ArkTS 要求显式类型 | 先赋给 `grpc.ClientOptions` / `grpc.CallOptions` 等类型的变量 |
| 明文连接 | `createInsecure()` | `createInsecure()`（h2c） | 直接使用；服务端需支持明文 HTTP/2 |
| TLS 校验 | 可用 `rejectUnauthorized: false` 跳过 | 始终校验，不支持跳过 | 自签名服务端传入 `rootCerts` + `grpc.ssl_target_name_override` |
| 通道选项 | `grpc.*` 与 `grpc-node.*` 均支持 | 仅 `grpc.*`（字符串 / 整数）生效 | 改用 `grpc.*` 选项 |
| 日志 | `setLogger(console)` | `setLogger(Partial<Console>)`，默认 hilog | 按需传入自定义 `error` / `info` / `debug` |
| 扩展点 | 自定义负载均衡器 / 解析器 / channelz / admin | 不提供，由 C core 原生实现 | 通过 `grpc.service_config` 等通道选项配置 |
| Server 端 | 支持 | 不支持 | 仅支持客户端，服务端请部署在其它平台 |

迁移步骤：

1. 修改导入语句：`import { grpc } from '@ohos/grpc'`。
2. 用 turbo-trans-protobuf + gRPC 插件重新生成消息代码与客户端类，替换 `loadPackageDefinition(protoLoader.loadSync(...))` 的加载方式。
3. 将 Node.js `Buffer` 替换为 `@ohos.buffer` 的 `Buffer`（`createSsl` 的入参、`-bin` 元数据值）。
4. 将内联的选项对象改为显式类型的变量。
5. 将 `grpc-node.*` 通道选项替换为对应的 `grpc.*` 选项。

## 关于混淆

演示工程在 `entry/build-profile.json5` 中关闭了混淆；`library` 模块未附带混淆保留规则（`library/obfuscation-rules.txt` 仅含模板内容）。若在开启混淆（尤其是 `-enable-property-obfuscation`）的工程中出现运行时错误，请在对应模块的 `obfuscation-rules.txt` 中添加保留规则，或关闭混淆后验证。

更多关于代码混淆的内容，请参考[代码混淆简介](https://docs.openharmony.cn/pages/v6.0/zh-cn/application-dev/arkts-utils/source-obfuscation-overview.md)。

## 常见问题

**Q：连接时报错 errorcode=201，提示权限不足**

errorcode 201 表示缺少网络权限。请在 `module.json5` 的 `requestPermissions` 中声明 `ohos.permission.INTERNET` 权限，详见[权限要求](#权限要求)章节。

**Q：使用 `createInsecure()` 明文连接失败，返回 `UNAVAILABLE`**

`createInsecure()` 创建的是明文（h2c）通道。请确认服务端在该端口上确实使用明文 HTTP/2；仅支持 TLS 的服务端会拒绝明文连接。对接 TLS 服务端请改用 `credentials.createSsl()`。

**Q：使用 `createSsl()` 连接自签名服务端返回 `UNAVAILABLE`，日志提示证书校验失败**

C core 始终校验服务端证书。请将服务端证书 PEM 作为 `rootCerts` 传入 `createSsl()`；证书 SAN 中不含服务端 IP 时，再通过通道选项 `'grpc.ssl_target_name_override'` 指定证书中的主机名，详见 [SSL/TLS](#ssltls) 章节。

**Q：调用立即返回 `DEADLINE_EXCEEDED`**

`CallOptions.deadline` 为绝对时间（`Date` 或毫秒时间戳），不是相对时长。请传入 `Date.now() + 超时毫秒数` 或 `new Date(...)`，详见 [CallOptions](#calloptions) 章节。

**Q：大数据响应时接收不完整或调用返回 `RESOURCE_EXHAUSTED`**

单条接收消息默认上限为 4 MB，超过时调用以 `RESOURCE_EXHAUSTED` 失败。请通过通道选项调大 `'grpc.max_receive_message_length'`，详见[大数据传输](#大数据传输)章节。

**Q：客户端流式 RPC（Client Streaming）调用后没有收到响应**

客户端流式调用的响应只经回调返回，流对象上不会触发 `'data'` 事件。请传入回调，并在发送完毕后调用 `end()`（半关闭），服务端收到写端关闭后才会返回汇总响应。

**Q：服务端流 / 双向流注册了 `'error'` 监听，但没有收到 `'end'` 事件**

与 Node.js `Readable` 语义一致，`'end'` 只在流被消费（注册了 `'data'` 监听或调用过 `read()`）后触发。若只想等待结束，请监听 `'status'` 或 `'close'`。

**Q：构造客户端时抛错 `Both interceptors and interceptor_providers were passed as options`**

`interceptors` 与 `interceptor_providers` 只能二选一，请删除其中一个。

**Q：是否支持 grpc Server 端？**

不支持，本库仅支持客户端。`Server` / `ServerCredentials` 等服务端类型仅为与上游类型对齐而保留。

**Q：构建时提示找不到 gRPC 插件（未生成 `XxxClient`）**

请确认 `libprotoc_arkts_grpc` 二进制已放置在 `.hvigor/cache/protoc-gen-ArkTS/` 目录；本仓库由根 `hvigorfile.ts` 自动从 `tools/protoc-gen-ArkTS/` 部署。若修改了 `turbo-trans-protobuf-GRPCPlugin/` 中的插件源码，需按其 README 重新编译并替换该目录下的二进制。

**Q：克隆后原生库文件异常 / 编译链接失败**

预编译 `.a` 由 Git LFS 管理，克隆后需执行 `git lfs pull`。

## 目录结构

```
|---- grpc-openharmony
|     |---- entry/               # 演示 HAP（示例代码）
|     |     |---- src/main/ets/pages/        # Index + 001 ~ 009 功能测试页
|     |     |---- src/main/ets/components/   # DemoTheme（设计令牌）、DemoWidgets（页面骨架 / 导航栏 / 分组列表 / 控制台）
|     |     |---- src/main/ets/turbo-trans-protobuf-generated/  # proto + 生成代码
|     |---- library/             # @ohos/grpc 核心库模块（HAR）
|     |     |---- Index.ts       # 入口（export { grpc }）
|     |     |---- src/main/ts/   # grpc-js 风格 TypeScript 客户端门面（client / call / channel / metadata / credentials / interceptors）
|     |     |---- src/main/cpp/
|     |     |     |---- grpc_core.cpp/.h     # gRPC C core 封装（Channel / Call / 完成队列与完成线程）
|     |     |     |---- grpc_napi.cpp        # NAPI 桥（grpcChannelCreate / grpcCallCreate / grpcCallSend … 12 个导出）
|     |     |     |---- napi_init.cpp        # 模块注册（libgrpc_napi.so）
|     |     |     |---- types/libgrpc_napi/  # NAPI 类型声明
|     |     |     |---- thirdparty/grpc/     # grpc 1.78.1 预编译静态库（Git LFS）
|     |---- grpc-server/         # Go 测试服务端（11 RPC，明文 / TLS）
|     |     |---- cmd/gencert/   # 自签证书生成
|     |     |---- cmd/smoketest/ # 全 RPC 冒烟测试
|     |---- turbo-trans-protobuf-GRPCPlugin/  # gRPC protoc 插件源码（生成 grpc-node 风格客户端绑定代码）
|     |     |---- src/protobuf_grpc.cpp      # 生成逻辑
|     |---- tools/protoc-gen-ArkTS/          # 插件二进制（Windows / Linux / macOS，构建时自动部署）
|     |---- hvigorfile.ts        # 注册 turbo-trans-protobuf 插件、部署 gRPC 插件二进制
|     |---- README.md            # 英文文档
|     |---- README_zh.md         # 中文文档
```

## 贡献代码

使用过程中发现任何问题，欢迎提 [Issue](https://github.com/harmony-lib/grpc-openharmony/issues) 或 [PR](https://github.com/harmony-lib/grpc-openharmony/pulls) 共建。

## 开源协议

本项目基于 [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)，请自由地享受和参与开源。
