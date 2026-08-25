#ifndef GRPC_HARMONY_CREDENTIALS_H
#define GRPC_HARMONY_CREDENTIALS_H

#include <string>
#include <map>

#include <grpc/grpc.h>
#include <grpc/credentials.h>

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// SslOptions – PEM data for TLS channel credentials
// ---------------------------------------------------------------------------
struct SslOptions {
    std::string pemRootCerts;      // CA certificate
    std::string pemPrivateKey;     // client private key  (optional)
    std::string pemCertChain;      // client cert chain    (optional)
};

// ---------------------------------------------------------------------------
// ChannelCredentials – wraps grpc_channel_credentials*
// ---------------------------------------------------------------------------
class ChannelCredentials {
public:
    // Factory methods
    static ChannelCredentials Insecure();
    static ChannelCredentials Ssl(const SslOptions &opts);

    ~ChannelCredentials();
    ChannelCredentials(const ChannelCredentials &) = delete;
    ChannelCredentials &operator=(const ChannelCredentials &) = delete;
    ChannelCredentials(ChannelCredentials &&other) noexcept;
    ChannelCredentials &operator=(ChannelCredentials &&other) noexcept;

    grpc_channel_credentials *raw() const { return creds_; }
    bool isInsecure() const { return insecure_; }

private:
    ChannelCredentials(grpc_channel_credentials *creds, bool insecure);
    grpc_channel_credentials *creds_{nullptr};
    bool insecure_{false};
};

// ---------------------------------------------------------------------------
// CallCredentials – wraps grpc_call_credentials*
// (e.g. OAuth2 token, Google IAM, etc.)
// ---------------------------------------------------------------------------
class CallCredentials {
public:
    // Factory: access-token based
    static CallCredentials AccessToken(const std::string &token);

    ~CallCredentials();
    CallCredentials(const CallCredentials &) = delete;
    CallCredentials &operator=(const CallCredentials &) = delete;
    CallCredentials(CallCredentials &&other) noexcept;
    CallCredentials &operator=(CallCredentials &&other) noexcept;

    grpc_call_credentials *raw() const { return creds_; }

private:
    explicit CallCredentials(grpc_call_credentials *creds);
    grpc_call_credentials *creds_{nullptr};
};

} // namespace grpc_harmony

#endif // GRPC_HARMONY_CREDENTIALS_H
