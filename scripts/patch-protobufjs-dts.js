/**
 * patch-protobufjs-dts.js — 用仓库内合并好的 index.d.ts 覆盖 oh_modules 中
 * @ohos/protobufjs 3.0.1 的类型声明。
 *
 * 背景：@ohos/protobufjs 3.0.1 的 index.d.ts 缺少 Root.load / Root.loadSync /
 * *.toDescriptor / descriptor 命名空间声明（运行时 JS 中存在），导致
 * library/src/main/ts/proto-loader.ts、util.ts 编译报错。
 * 仓库根目录 protobufjs/index.d.ts 是合并后的完整声明（以 3.0.1 官方声明为
 * 基底，补入上述扩展），本脚本将其复制到 oh_modules。
 *
 * 用法（ohpm install 之后执行一次；ohpm install 可能还原官方声明）：
 *   node scripts/patch-protobufjs-dts.js
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const src = path.join(root, 'protobufjs', 'index.d.ts');
const dst = path.join(
  root,
  'oh_modules', '.ohpm', '@ohos+protobufjs@3.0.1', 'oh_modules', '@ohos',
  'protobufjs', 'src', 'main', 'ets', 'index.d.ts'
);

if (!fs.existsSync(src)) {
  console.error('missing source:', src);
  process.exit(1);
}
if (!fs.existsSync(path.dirname(dst))) {
  console.error('target not installed (run ohpm install first):', dst);
  process.exit(1);
}
const content = fs.readFileSync(src, 'utf8');
if (fs.existsSync(dst) && fs.readFileSync(dst, 'utf8') === content) {
  console.log('already patched:', dst);
} else {
  fs.writeFileSync(dst, content);
  console.log('patched:', dst);
}