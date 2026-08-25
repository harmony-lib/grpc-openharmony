/**
 * GrpcCredentials – 通道凭证和调用凭证
 *
 * 提供不安全连接（明文）和 SSL/TLS 连接的通道凭证，
 * 以及基于 Access Token 和自定义元数据的调用凭证。
 */

/**
 * SSL/TLS 配置选项
 *
 * @property pemRootCerts  PEM 格式的根证书（CA 证书），用于验证服务端
 * @property pemPrivateKey PEM 格式的客户端私钥（双向 TLS 时需要）
 * @property pemCertChain  PEM 格式的客户端证书链（双向 TLS 时需要）
 */
export interface SslOptions {
  pemRootCerts?: string;
  pemPrivateKey?: string;
  pemCertChain?: string;
}

/**
 * ChannelCredentials – wraps channel-level authentication
 */
export class ChannelCredentials {
  readonly type: 'insecure' | 'ssl';
  readonly sslOptions?: SslOptions;

  private constructor(type: 'insecure' | 'ssl', sslOptions?: SslOptions) {
    this.type = type;
    this.sslOptions = sslOptions;
  }

  /**
   * Create insecure (plaintext) credentials
   */
  static Insecure(): ChannelCredentials {
    return new ChannelCredentials('insecure');
  }

  /**
   * Create SSL/TLS credentials
   */
  static Ssl(options: SslOptions = {}): ChannelCredentials {
    return new ChannelCredentials('ssl', options);
  }
}

/**
 * CallCredentials – per-call authentication (e.g. Bearer token)
 */
export class CallCredentials {
  readonly type: string;
  readonly data: Record<string, string>;

  private constructor(type: string, data: Record<string, string>) {
    this.type = type;
    this.data = data;
  }

  /**
   * Create access-token based call credentials
   */
  static AccessToken(token: string): CallCredentials {
    return new CallCredentials('access_token', {
      'authorization': `Bearer ${token}`
    });
  }

  /**
   * Create from arbitrary metadata
   */
  static FromMetadata(metadata: Record<string, string>): CallCredentials {
    return new CallCredentials('metadata', metadata);
  }
}
