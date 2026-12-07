# protoc-gen-ArkTS gRPC Plugin

A native plugin that provides gRPC Client code generation capability for the [TurboTransProtobuf](https://gitcode.com/openharmony-sig/turbo_trans) serialization framework.

## Overview

This plugin is an extension component of [TurboTransProtobuf](https://gitcode.com/openharmony-sig/turbo_trans). During the build process, TurboTransProtobuf automatically checks whether the `libprotoc_arkts_grpc` dynamic library exists in the `protoc-gen-ArkTS` directory. If the binary is detected, it will automatically generate gRPC Client binding code for the `service` definitions in the proto file, alongside the Protobuf serialization code.

The generated Client code depends on `@ohos/grpc` and supports the following four gRPC call patterns:

- **Unary** — Request-response call
- **Server Streaming** — Server-side streaming
- **Client Streaming** — Client-side streaming
- **Duplex Streaming** — Bidirectional streaming

## Prerequisites

- [TurboTransProtobuf](https://gitcode.com/openharmony-sig/turbo_trans) serialization framework is integrated
- The proto file contains `service` definitions

## Installation

> This directory holds the plugin source inside the grpc-openharmony repository. The repository ships the prebuilt binaries in `tools/protoc-gen-ArkTS/`, which the root `hvigorfile.ts` deploys automatically at build time, so no manual download is needed. After changing the source here, build it as described in "Building from Source" and copy the output from `build/` to `tools/protoc-gen-ArkTS/`.

### 1. Download the Binary

Download the dynamic library for your development platform from the repository's [build](https://gitcode.com/CPF-ApplicationTPC/ohos_grpc_node/tree/master/turbo-trans-protobuf-GRPCPlugin/build) page:

| Platform | File Name |
|----------|-----------|
| Windows | `libprotoc_arkts_grpc.dll` |
| Linux | `libprotoc_arkts_grpc.so` |
| macOS | `libprotoc_arkts_grpc.dylib` |

### 2. Place in the Designated Directory

Place the downloaded dynamic library file into the `protoc-gen-ArkTS` directory in your project:

```
your_project/
└── .hvigor/
    └── cache/
        └── protoc-gen-ArkTS/
            └── libprotoc_arkts_grpc.dll   # Windows
            # or libprotoc_arkts_grpc.so    # Linux
            # or libprotoc_arkts_grpc.dylib # macOS
```

> **Note**: The `protoc-gen-ArkTS` directory is automatically created by the [TurboTransProtobuf](https://gitcode.com/openharmony-sig/turbo_trans) build plugin; no manual creation is needed.

## Usage

### Step 1: Configure TurboTransProtobuf

Follow the [TurboTransProtobuf documentation](https://gitcode.com/openharmony-sig/turbo_trans) to complete the framework installation and build plugin configuration:

1. Install the dependency: `ohpm install @hadss/turbo-trans-protobuf`
2. Configure the plugin dependency in `hvigor/hvigor-config.json5`
3. Register `turboTransProtobufPlugin` in `hvigorfile.ts`

### Step 2: Place the gRPC Plugin Binary

Place the `libprotoc_arkts_grpc` dynamic library into the `protoc-gen-ArkTS` directory (see the installation steps above).

### Step 3: Write a Proto File with Service Definitions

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

### Step 4: Build to Generate Code

Execute the project build. The TurboTransProtobuf plugin will automatically:

1. Generate Protobuf message serialization/deserialization code
2. Upon detecting the `libprotoc_arkts_grpc` binary, automatically generate gRPC Client binding code

The generated code is located in the directory specified by the `saveDir` parameter.

### Step 5: Use the gRPC Client

```typescript
import { CalculatorClient } from '../protobuf/Calculator';
import { grpc } from '@ohos/grpc';

// Create a Client instance
const client = new CalculatorClient(
  'localhost:50051',
  grpc.credentials.createInsecure()
);

// Make a Unary call
client.Add({ a: 1, b: 2 }, (err, response) => {
  if (err) {
    console.error('gRPC error:', err);
    return;
  }
  console.info('Result:', response.result);
});
```

## Build from Source

To compile the dynamic library from source, a C++17 build environment is required.

> **⚠️ Windows users**: If you are using **MinGW-w64 (GCC)**, specify the `-G "MinGW Makefiles"` generator explicitly (see below). Without this, CMake defaults to NMake Makefiles and will fail with `'nmake' failed with: no such file or directory` if MSVC is not installed. If MSVC is installed, the default NMake generator works fine and no `-G` flag is needed.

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

> If MSVC is installed, use the default generator (without `-G`) and the static linking configuration in `CMakeLists.txt` is not needed.

The build artifacts are output to the `build/` directory:

| Platform | Artifact |
|----------|----------|
| Windows | `build/libprotoc_arkts_grpc.dll` |
| Linux | `build/libprotoc_arkts_grpc.so` |
| macOS | `build/libprotoc_arkts_grpc.dylib` |

### ⚠️ Windows Build Notes

When compiling on Windows with **MinGW-w64 (GCC)**, the `CMakeLists.txt` is configured with `-static-libgcc -static-libstdc++` to statically link the GCC runtime. This ensures the resulting DLL has **no dependency** on `libgcc_s_seh-1.dll` or `libstdc++-6.dll`, and can be copied directly to other Windows machines without MinGW installed.

> **Do not remove this static linking configuration.** Without it, the compiled DLL will dynamically depend on MinGW runtime libraries (`libgcc_s_seh-1.dll`, `libstdc++-6.dll`), causing a `failed to load dynamic library` error on Windows machines that do not have MinGW installed.
>
> If compiling with **MSVC**, this configuration is not needed — MSVC's default UCRT runtime is built into Windows 10+.


## Related Links

- [TurboTransProtobuf Repository](https://gitcode.com/openharmony-sig/turbo_trans) — Serialization framework core library and build plugin

## Contributing

If you encounter any issues, feel free to open an [Issue](https://gitcode.com/CPF-ApplicationTPC/ohos_grpc_node/issues) or submit a [PR](https://gitcode.com/CPF-ApplicationTPC/ohos_grpc_node/pulls).

## License

This project is licensed under the [Apache License 2.0](https://gitcode.com/CPF-ApplicationTPC/ohos_grpc_node/blob/master/LICENSE). You are free to use and contribute to this open source project.
