# protoc-gen-ArkTS gRPC Plugin

为 [TurboTransProtobuf](https://gitcode.com/openharmony-sig/turbo_trans) 序列化框架提供 gRPC Client 代码生成能力的原生插件。

## 概述

本插件是 [TurboTransProtobuf](https://gitcode.com/openharmony-sig/turbo_trans) 的扩展组件。TurboTransProtobuf 在编译期会自动检测 `protoc-gen-ArkTS` 目录下是否存在 `libprotoc_arkts_grpc` 动态库，若检测到该二进制文件，则会在生成 Protobuf 序列化代码的同时，自动为 proto 文件中定义的 `service` 生成对应的 gRPC Client 绑定代码。

生成的 Client 代码依赖 `@ohos/grpc`，支持以下四种 gRPC 调用模式：

- **Unary** — 一元调用（请求-响应）
- **Server Streaming** — 服务端流式
- **Client Streaming** — 客户端流式
- **Duplex Streaming** — 双向流式

## 前置条件

- 已集成 [TurboTransProtobuf](https://gitcode.com/openharmony-sig/turbo_trans) 序列化框架
- proto 文件中包含 `service` 定义

## 安装

> 本目录是 grpc-openharmony 仓库内的插件源码。仓库已携带编译好的二进制（`tools/protoc-gen-ArkTS/`），构建时由根目录 `hvigorfile.ts` 自动部署，无需手动下载。修改本目录源码后，按下文「从源码构建」编译，并把 `build/` 下的产物复制到 `tools/protoc-gen-ArkTS/`。

### 1. 下载二进制文件

根据开发平台，从仓库的 [build](https://gitcode.com/CPF-ApplicationTPC/ohos_grpc_node/tree/master/turbo-trans-protobuf-GRPCPlugin/build) 页面下载对应的动态库文件：

| 平台 | 文件名 |
|------|--------|
| Windows | `libprotoc_arkts_grpc.dll` |
| Linux | `libprotoc_arkts_grpc.so` |
| macOS | `libprotoc_arkts_grpc.dylib` |

### 2. 放置到指定目录

将下载的动态库文件放入工程中的 `protoc-gen-ArkTS` 目录下：

```
your_project/
└── .hvigor/
    └── cache/
        └── protoc-gen-ArkTS/
            └── libprotoc_arkts_grpc.dll   # Windows
            # 或 libprotoc_arkts_grpc.so    # Linux
            # 或 libprotoc_arkts_grpc.dylib # macOS
```

> **说明**：`protoc-gen-ArkTS` 目录由 [TurboTransProtobuf](https://gitcode.com/openharmony-sig/turbo_trans) 编译插件自动创建，无需手动新建。

## 使用流程

### 步骤 1：配置 TurboTransProtobuf

按照 [TurboTransProtobuf 使用文档](https://gitcode.com/openharmony-sig/turbo_trans) 完成框架安装与编译插件配置：

1. 安装依赖：`ohpm install @hadss/turbo-trans-protobuf`
2. 配置 `hvigor/hvigor-config.json5` 中的插件依赖
3. 在 `hvigorfile.ts` 中注册 `turboTransProtobufPlugin`

### 步骤 2：放置 gRPC 插件二进制

将 `libprotoc_arkts_grpc` 动态库放入 `protoc-gen-ArkTS` 目录（见上方安装步骤）。

### 步骤 3：编写包含 service 的 proto 文件

```protobuf
syntax = "proto3";

package calculation;

message AddRequest {
  int32 a = 1;
  int32 b = 2;
}

message AddResponse {
  int32 result = 1;
}

service Calculator {
  rpc Add(AddRequest) returns (AddResponse);
}
```

### 步骤 4：编译生成代码

执行工程编译，TurboTransProtobuf 插件将自动：

1. 生成 Protobuf 消息的序列化/反序列化代码
2. 检测到 `libprotoc_arkts_grpc` 二进制后，自动生成 gRPC Client 绑定代码

生成代码位于 `saveDir` 参数指定的目录中。

### 步骤 5：使用 gRPC Client

```typescript
import { CalculatorClient } from '../protobuf/Calculator';
import { grpc } from '@ohos/grpc';

// 创建 Client 实例
const client = new CalculatorClient(
  'localhost:50051',
  grpc.credentials.createInsecure()
);

// 发起 Unary 调用
client.Add({ a: 1, b: 2 }, (err, response) => {
  if (err) {
    console.error('gRPC error:', err);
    return;
  }
  console.info('Result:', response.result);
});
```

## 从源码构建

如需自行编译动态库，需具备 C++17 编译环境。

> **⚠️ Windows 用户**：若使用 **MinGW-w64 (GCC)**，需显式指定 `-G "MinGW Makefiles"` 生成器（见下方说明）。否则 CMake 默认使用 NMake Makefiles，在未安装 MSVC 时会报 `'nmake' failed with: no such file or directory` 错误。若已安装 MSVC，则默认生成器即可正常使用，无需指定 `-G`。

### Linux / macOS

```bash
cd turbo-trans-protobuf-GRPCPlugin
cmake -S . -B build_cmake
cmake --build build_cmake --config Release
```

### Windows (MinGW-w64)

```bash
cd turbo-trans-protobuf-GRPCPlugin
cmake -S . -B build_cmake -G "MinGW Makefiles"
cmake --build build_cmake --config Release
```

> 若已安装 MSVC，使用默认生成器（不指定 `-G`）即可，`CMakeLists.txt` 中的静态链接配置也无需使用。

编译产物输出至 `build/` 目录：

| 平台 | 产物 |
|------|------|
| Windows | `build/libprotoc_arkts_grpc.dll` |
| Linux | `build/libprotoc_arkts_grpc.so` |
| macOS | `build/libprotoc_arkts_grpc.dylib` |

### ⚠️ Windows 平台编译注意事项

Windows 下使用 **MinGW-w64 (GCC)** 编译时，`CMakeLists.txt` 已配置 `-static-libgcc -static-libstdc++` 静态链接 GCC 运行时，确保编译出的 DLL **不依赖** `libgcc_s_seh-1.dll` 和 `libstdc++-6.dll`，可直接拷贝到其他未安装 MinGW 的 Windows 电脑上使用。

> **切勿移除该静态链接配置**。若移除，编译出的 DLL 将动态依赖 MinGW 运行时库（`libgcc_s_seh-1.dll`、`libstdc++-6.dll`），在其他未安装 MinGW 环境的 Windows 电脑上加载时会报 `failed to load dynamic library` 错误。
>
> 若使用 **MSVC** 编译，则无需此配置，MSVC 默认链接的 UCRT 运行时在 Windows 10+ 上已内置。


## 相关链接

- [TurboTransProtobuf 源库](https://gitcode.com/openharmony-sig/turbo_trans) — 序列化框架核心库及编译插件

## 贡献代码

使用过程中发现任何问题，欢迎提 [Issue](https://gitcode.com/CPF-ApplicationTPC/ohos_grpc_node/issues) 或 [PR](https://gitcode.com/CPF-ApplicationTPC/ohos_grpc_node/pulls) 共建。

## 开源协议

本项目基于 [Apache License 2.0](https://gitcode.com/CPF-ApplicationTPC/ohos_grpc_node/blob/master/LICENSE)，请自由地享受和参与开源。