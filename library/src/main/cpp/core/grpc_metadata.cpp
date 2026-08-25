/**
 * @file grpc_metadata.cpp
 * @brief gRPC 元数据管理实现，提供键值对的增删改查及与 gRPC 原生格式的互转
 *
 * 元数据（Metadata）是 gRPC 调用中附加的键值对信息，类似于 HTTP 头。
 * 本模块提供 C++ 层的元数据操作接口，并支持与 grpc_metadata_array 的相互转换。
 */

#include "grpc_metadata.h"
#include <cstring>
#include <algorithm>
#include <grpc/support/alloc.h>

namespace grpc_harmony {

/**
 * @brief 添加一个键值对（允许同一键存在多个值）
 *
 * @param key   元数据键名
 * @param value 元数据值
 */
void Metadata::add(const std::string &key, const std::string &value) {
    entries_.emplace_back(key, value);
}

/**
 * @brief 设置键值对（替换该键的所有已有值）
 *
 * 先移除所有同名键的条目，再添加新值，确保每个键只有一个值。
 *
 * @param key   元数据键名
 * @param value 元数据值
 */
void Metadata::set(const std::string &key, const std::string &value) {
    entries_.erase(
        std::remove_if(entries_.begin(), entries_.end(),
            [&key](const Entry &e) { return e.first == key; }),
        entries_.end());
    entries_.emplace_back(key, value);
}

/**
 * @brief 移除指定键的所有条目
 *
 * @param key 要移除的元数据键名
 */
void Metadata::remove(const std::string &key) {
    entries_.erase(
        std::remove_if(entries_.begin(), entries_.end(),
            [&key](const Entry &e) { return e.first == key; }),
        entries_.end());
}

/**
 * @brief 获取指定键的第一个值
 *
 * @param key 元数据键名
 * @return 对应的值，若键不存在则返回空字符串
 */
std::string Metadata::get(const std::string &key) const {
    for (const auto &e : entries_) {
        if (e.first == key) return e.second;
    }
    return {};
}

/**
 * @brief 获取指定键的所有值（同一键可对应多个值）
 *
 * @param key 元数据键名
 * @return 所有匹配值的向量
 */
std::vector<std::string> Metadata::getAll(const std::string &key) const {
    std::vector<std::string> result;
    for (const auto &e : entries_) {
        if (e.first == key) result.push_back(e.second);
    }
    return result;
}

/**
 * @brief 检查是否包含指定键
 *
 * @param key 元数据键名
 * @return true 存在该键，false 不存在
 */
bool Metadata::contains(const std::string &key) const {
    for (const auto &e : entries_) {
        if (e.first == key) return true;
    }
    return false;
}

/**
 * @brief 从 gRPC 原生元数据数组创建 Metadata 对象
 *
 * 遍历 grpc_metadata_array 中的每个条目，将 grpc_slice 转换为 std::string。
 *
 * @param arr gRPC 原生元数据数组
 * @return 构造好的 Metadata 对象
 */
Metadata Metadata::fromGrpcArray(const grpc_metadata_array &arr) {
    Metadata md;
    for (size_t i = 0; i < arr.count; ++i) {
        const auto &kv = arr.metadata[i];
        std::string key(reinterpret_cast<const char *>(GRPC_SLICE_START_PTR(kv.key)),
                        GRPC_SLICE_LENGTH(kv.key));
        std::string val(reinterpret_cast<const char *>(GRPC_SLICE_START_PTR(kv.value)),
                        GRPC_SLICE_LENGTH(kv.value));
        md.add(key, val);
    }
    return md;
}

/**
 * @brief 将 Metadata 对象转换为 gRPC 原生元数据数组
 *
 * 为每个条目创建 grpc_slice 副本，调用方需负责调用 grpc_metadata_array_destroy 释放。
 *
 * @return gRPC 原生元数据数组
 */
grpc_metadata_array Metadata::toGrpcArray() const {
    grpc_metadata_array arr;
    grpc_metadata_array_init(&arr);
    arr.count = entries_.size();
    arr.metadata = static_cast<grpc_metadata *>(
        gpr_malloc(sizeof(grpc_metadata) * entries_.size()));
    for (size_t i = 0; i < entries_.size(); ++i) {
        arr.metadata[i].key =
            grpc_slice_from_copied_string(entries_[i].first.c_str());
        arr.metadata[i].value =
            grpc_slice_from_copied_buffer(entries_[i].second.c_str(),
                                          entries_[i].second.size());
    }
    return arr;
}

} // namespace grpc_harmony
