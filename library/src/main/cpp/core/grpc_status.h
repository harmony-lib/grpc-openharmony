#ifndef GRPC_HARMONY_STATUS_H
#define GRPC_HARMONY_STATUS_H

#include <string>
#include <grpc/status.h>

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// StatusCode – mirrors grpc_status_code from the C core
// ---------------------------------------------------------------------------
enum class StatusCode {
    OK                 = GRPC_STATUS_OK,
    CANCELLED          = GRPC_STATUS_CANCELLED,
    UNKNOWN            = GRPC_STATUS_UNKNOWN,
    INVALID_ARGUMENT   = GRPC_STATUS_INVALID_ARGUMENT,
    DEADLINE_EXCEEDED  = GRPC_STATUS_DEADLINE_EXCEEDED,
    NOT_FOUND          = GRPC_STATUS_NOT_FOUND,
    ALREADY_EXISTS     = GRPC_STATUS_ALREADY_EXISTS,
    PERMISSION_DENIED  = GRPC_STATUS_PERMISSION_DENIED,
    RESOURCE_EXHAUSTED = GRPC_STATUS_RESOURCE_EXHAUSTED,
    FAILED_PRECONDITION = GRPC_STATUS_FAILED_PRECONDITION,
    ABORTED            = GRPC_STATUS_ABORTED,
    OUT_OF_RANGE       = GRPC_STATUS_OUT_OF_RANGE,
    UNIMPLEMENTED      = GRPC_STATUS_UNIMPLEMENTED,
    INTERNAL           = GRPC_STATUS_INTERNAL,
    UNAVAILABLE        = GRPC_STATUS_UNAVAILABLE,
    DATA_LOSS          = GRPC_STATUS_DATA_LOSS,
    UNAUTHENTICATED    = GRPC_STATUS_UNAUTHENTICATED,
};

// ---------------------------------------------------------------------------
// Status – lightweight value type carrying code + detail message
// ---------------------------------------------------------------------------
class Status {
public:
    Status() : code_(StatusCode::OK) {}
    Status(StatusCode code, const std::string &details = "")
        : code_(code), details_(details) {}

    StatusCode code() const { return code_; }
    const std::string &details() const { return details_; }
    bool ok() const { return code_ == StatusCode::OK; }

    static Status Ok() { return Status(StatusCode::OK); }

private:
    StatusCode  code_;
    std::string details_;
};

} // namespace grpc_harmony

#endif // GRPC_HARMONY_STATUS_H
