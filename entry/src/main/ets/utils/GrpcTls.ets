/**
 * GrpcTls — @ohos/grpc 演示用 TLS 凭据助手。
 *
 * @ohos/grpc 使用 gRPC C core 原生传输，会真正校验服务端证书。
 * 演示服务端（grpc-server，`go run . -tls`）使用自签名证书，因此需要：
 *   1. 把服务端证书作为根证书传入 createSsl（rawfile/grpc_server_cert.pem，
 *      即 grpc-server/certs/server.crt，由 `go run ./cmd/gencert` 生成）；
 *   2. 通过 grpc.ssl_target_name_override 把校验主机名固定为证书 SAN 中的
 *      localhost（服务端 IP 可变，证书 SAN 含 localhost/127.0.0.1/192.168.43.4）。
 */

import { grpc } from '@ohos/grpc';
import { resourceManager } from '@kit.LocalizationKit';
import buffer from '@ohos.buffer';

const CERT_FILE: string = 'grpc_server_cert.pem';

export class GrpcTls {
  /** 证书 SAN 中的主机名；服务端 IP 可变，用它覆盖校验主机名。 */
  static readonly TARGET_NAME_OVERRIDE: string = 'localhost';

  private static cachedCert: buffer.Buffer | null = null;

  /** 读取并缓存演示服务端证书（PEM，Buffer 形式，与 grpc-node 的 createSsl 入参一致）。 */
  static getServerCert(rm: resourceManager.ResourceManager): buffer.Buffer {
    if (GrpcTls.cachedCert === null) {
      const bytes: Uint8Array = rm.getRawFileContentSync(CERT_FILE);
      GrpcTls.cachedCert = buffer.from(bytes.buffer as ArrayBuffer);
    }
    return GrpcTls.cachedCert;
  }

  /** 创建信任演示服务端证书的 TLS 凭据。 */
  static createSsl(rm: resourceManager.ResourceManager): grpc.ChannelCredentials {
    return grpc.credentials.createSsl(GrpcTls.getServerCert(rm));
  }
}