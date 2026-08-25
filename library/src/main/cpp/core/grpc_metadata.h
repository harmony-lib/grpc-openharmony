#ifndef GRPC_HARMONY_METADATA_H
#define GRPC_HARMONY_METADATA_H

#include <string>
#include <vector>
#include <utility>

#include <grpc/grpc.h>

namespace grpc_harmony {

// ---------------------------------------------------------------------------
// Metadata – ordered key-value pairs attached to gRPC calls
//
// Keys are always lower-case ASCII (per gRPC spec).
// Binary metadata keys MUST end with "-bin".
// ---------------------------------------------------------------------------
class Metadata {
public:
    using Entry = std::pair<std::string, std::string>;

    Metadata() = default;

    // ── mutation ──────────────────────────────────────────────────────────
    void add(const std::string &key, const std::string &value);
    void set(const std::string &key, const std::string &value);   // replace all
    void remove(const std::string &key);

    // ── query ─────────────────────────────────────────────────────────────
    std::string get(const std::string &key) const;                // first value
    std::vector<std::string> getAll(const std::string &key) const;
    bool contains(const std::string &key) const;
    size_t size() const { return entries_.size(); }
    bool empty() const { return entries_.empty(); }

    // ── iteration ─────────────────────────────────────────────────────────
    const std::vector<Entry> &entries() const { return entries_; }

    // ── conversion helpers (C core ↔ C++) ─────────────────────────────────
    static Metadata fromGrpcArray(const grpc_metadata_array &arr);
    // Caller must grpc_metadata_array_destroy() the result
    grpc_metadata_array toGrpcArray() const;

private:
    std::vector<Entry> entries_;
};

} // namespace grpc_harmony

#endif // GRPC_HARMONY_METADATA_H
