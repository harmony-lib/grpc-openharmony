import { appTasks } from '@ohos/hvigor-ohos-plugin';
import { turboTransProtobufPlugin } from '@hadss/turbo-trans-protobuf-plugin'
import * as fs from 'fs';
import * as path from 'path';

// README 方案二（ohos_grpc_node）：proto → ArkTS 消息代码 + gRPC 客户端绑定。
// turbo-trans-protobuf 插件在 .hvigor/cache/protoc-gen-ArkTS/ 下检测到
// libprotoc_arkts_grpc.dll 时，额外生成 grpc-node 风格的 XxxClient
// （import { grpc, ServiceDefinition } from '@ohos/grpc'，即本仓库 library 模块）。
// protoc.exe / protoc-gen-ArkTS.exe / include 由插件自动下载；gRPC 插件二进制
// 随仓库携带于 tools/protoc-gen-ArkTS/，这里在构建前自动部署到缓存目录。
function ensureGrpcProtocPlugin(): void {
  const srcDir = path.join(__dirname, 'tools', 'protoc-gen-ArkTS');
  const dstDir = path.join(__dirname, '.hvigor', 'cache', 'protoc-gen-ArkTS');
  if (!fs.existsSync(srcDir)) {
    return;
  }
  fs.mkdirSync(dstDir, { recursive: true });
  for (const name of fs.readdirSync(srcDir)) {
    const dst = path.join(dstDir, name);
    if (!fs.existsSync(dst)) {
      fs.copyFileSync(path.join(srcDir, name), dst);
    }
  }
}

ensureGrpcProtocPlugin();

export default {
  system: appTasks, /* Built-in plugin of Hvigor. It cannot be modified. */
  plugins: [
    turboTransProtobufPlugin({
      saveDir: 'src/main/ets/turbo-trans-protobuf-generated',
      scanDir: ['src/main/ets/turbo-trans-protobuf-generated']
    }),
  ]
}