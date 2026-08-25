/**
 * @file grpc_credentials.cpp
 * @brief gRPC 凭证管理实现，提供通道凭证和调用凭证的创建与管理
 *
 * 封装 gRPC-Core 的凭证 API，支持不安全连接（明文）和 SSL/TLS 连接，
 * 以及基于 Access Token 的调用级凭证。
 */

#include "grpc_credentials.h"
#include "grpc/support/alloc.h"
#include <cstring>
namespace grpc_harmony {

// ---------------------------------------------------------------------------
// ChannelCredentials — 通道级凭证，决定连接的安全性
// ---------------------------------------------------------------------------

/**
 * @brief 构造通道凭证，接管底层 gRPC 凭证指针的所有权
 *
 * @param creds    gRPC 原生通道凭证指针，由本对象负责释放
 * @param insecure 是否为不安全（明文）连接
 */
ChannelCredentials::ChannelCredentials(grpc_channel_credentials *creds, bool insecure)
    : creds_(creds), insecure_(insecure) {}

/**
 * @brief 析构函数，释放底层 gRPC 通道凭证资源
 */
ChannelCredentials::~ChannelCredentials() {
    if (creds_) {
        grpc_channel_credentials_release(creds_);
        creds_ = nullptr;
    }
}

/**
 * @brief 移动构造函数，从另一个凭证对象转移所有权
 */
ChannelCredentials::ChannelCredentials(ChannelCredentials &&other) noexcept
    : creds_(other.creds_), insecure_(other.insecure_) {
    other.creds_ = nullptr;
    other.insecure_ = false;
}

/**
 * @brief 移动赋值运算符，释放当前资源并接管对方的所有权
 */
ChannelCredentials &ChannelCredentials::operator=(ChannelCredentials &&other) noexcept {
    if (this != &other) {
        if (creds_) grpc_channel_credentials_release(creds_);
        creds_ = other.creds_;
        insecure_ = other.insecure_;
        other.creds_ = nullptr;
        other.insecure_ = false;
    }
    return *this;
}

/**
 * @brief 创建不安全（明文）通道凭证
 *
 * 使用 grpc_insecure_credentials_create()，数据不加密，仅适用于开发/测试环境。
 */
ChannelCredentials ChannelCredentials::Insecure() {
    return ChannelCredentials(grpc_insecure_credentials_create(), true);
}

/**
 * @brief 创建 SSL/TLS 通道凭证
 *
 * 支持单向 TLS（仅服务端证书验证）和双向 TLS（客户端也提供证书）。
 *
 * @param opts SSL 配置选项，包含根证书、私钥和证书链
 * @return 配置好的 SSL 通道凭证
 */
ChannelCredentials ChannelCredentials::Ssl(const SslOptions &opts) {
    grpc_ssl_pem_key_cert_pair keyCertPair;
    // 仅当私钥和证书链都提供时才构建密钥证书对
    if (!opts.pemPrivateKey.empty() && !opts.pemCertChain.empty()) {
        keyCertPair.private_key = opts.pemPrivateKey.c_str();
        keyCertPair.cert_chain  = opts.pemCertChain.c_str();
    } else {
        keyCertPair.private_key = nullptr;
        keyCertPair.cert_chain  = nullptr;
    }

    grpc_channel_credentials *creds = grpc_ssl_credentials_create(
        opts.pemRootCerts.empty() ? nullptr : opts.pemRootCerts.c_str(),
        opts.pemPrivateKey.empty() ? nullptr : &keyCertPair,
        nullptr, nullptr);

    return ChannelCredentials(creds, false);
}

// ---------------------------------------------------------------------------
// CallCredentials — 调用级凭证，用于在每次 RPC 调用中附加认证信息
// ---------------------------------------------------------------------------

/**
 * @brief 构造调用凭证，接管底层 gRPC 调用凭证指针的所有权
 */
CallCredentials::CallCredentials(grpc_call_credentials *creds)
    : creds_(creds) {}

/**
 * @brief 析构函数，释放底层 gRPC 调用凭证资源
 */
CallCredentials::~CallCredentials() {
    if (creds_) {
        grpc_call_credentials_release(creds_);
        creds_ = nullptr;
    }
}

/**
 * @brief 移动构造函数，转移调用凭证的所有权
 */
CallCredentials::CallCredentials(CallCredentials &&other) noexcept
    : creds_(other.creds_) {
    other.creds_ = nullptr;
}

/**
 * @brief 移动赋值运算符，释放当前资源并接管对方的调用凭证
 */
CallCredentials &CallCredentials::operator=(CallCredentials &&other) noexcept {
    if (this != &other) {
        if (creds_) grpc_call_credentials_release(creds_);
        creds_ = other.creds_;
        other.creds_ = nullptr;
    }
    return *this;
}

// ---------------------------------------------------------------------------
// AccessToken 插件 — 同步元数据回调实现
// ---------------------------------------------------------------------------

/**
 * @brief AccessToken 插件的共享状态，通过插件的 destroy 回调进行引用计数管理
 */
struct AccessTokenState {
    std::string token; // 格式为 "Bearer <token>"
};

/**
 * @brief AccessToken 插件的元数据获取回调（同步模式）
 *
 * 在每次 RPC 调用时被 gRPC 框架调用，将 Bearer Token 注入到
 * "authorization" 元数据头中。返回 1 表示同步完成。
 *
 * @param state         指向 AccessTokenState 的指针
 * @param creds_md      输出的元数据数组
 * @param num_creds_md  输出的元数据条目数量
 * @param status        输出的调用状态码
 * @return 1 表示同步完成（非零值）
 */
static int accessTokenGetMetadata(
    void *state, grpc_auth_metadata_context /*context*/,
    grpc_credentials_plugin_metadata_cb /*cb*/, void * /*user_data*/,
    grpc_metadata creds_md[GRPC_METADATA_CREDENTIALS_PLUGIN_SYNC_MAX],
    size_t *num_creds_md, grpc_status_code *status,
    const char ** /*error_details*/) {

    auto *s = static_cast<AccessTokenState *>(state);

    // 填充单个 "authorization" 元数据条目（同步方式）
    creds_md[0].key   = grpc_slice_from_static_string("authorization");
    creds_md[0].value = grpc_slice_from_copied_buffer(s->token.c_str(),
                                                       s->token.size());
    *num_creds_md = 1;
    *status       = GRPC_STATUS_OK;
    return 1; // 非零值表示同步完成
}

/**
 * @brief 返回插件的调试字符串，用于日志和诊断
 */
static char *accessTokenDebugString(void * /*state*/) {
    const char msg[] = "AccessTokenCallCredentials";
    char *copy = static_cast<char *>(gpr_malloc(sizeof(msg)));
    memcpy(copy, msg, sizeof(msg));
    return copy;
}

/**
 * @brief 插件销毁回调，释放 AccessTokenState 占用的内存
 */
static void accessTokenDestroy(void *state) {
    delete static_cast<AccessTokenState *>(state);
}

/**
 * @brief 创建基于 Access Token 的调用凭证
 *
 * 将传入的 token 以 "Bearer <token>" 格式注入到每次 RPC 调用的
 * authorization 元数据头中，安全级别为 GRPC_PRIVACY_AND_INTEGRITY。
 *
 * @param token 不含 "Bearer " 前缀的原始令牌字符串
 * @return 配置好的调用凭证对象
 */
CallCredentials CallCredentials::AccessToken(const std::string &token) {
    auto *state = new AccessTokenState{"Bearer " + token};

    grpc_metadata_credentials_plugin plugin;
    plugin.get_metadata  = accessTokenGetMetadata;
    plugin.debug_string  = accessTokenDebugString;
    plugin.destroy       = accessTokenDestroy;
    plugin.state         = state;
    plugin.type          = "access_token";

    grpc_call_credentials *creds = grpc_metadata_credentials_create_from_plugin(
        plugin, GRPC_PRIVACY_AND_INTEGRITY, nullptr);

    return CallCredentials(creds);
}

} // namespace grpc_harmony
