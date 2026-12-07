//
// Created on 2026/6/1.
//
// Node APIs are not fully supported. To solve the compilation error of the interface cannot be found,
// please include "napi/native_api.h".

#ifndef OHOS_GRPC_NODE_PROTOBUF_GRPC_H
#define OHOS_GRPC_NODE_PROTOBUF_GRPC_H

#include <string>

// 跨平台宏定义
#ifdef _WIN32
#define EXPORT __declspec(dllexport)
#else
#define EXPORT
#endif

#ifdef __cplusplus
extern "C" {
#endif

// 方法信息结构体
typedef struct MethodInfo{
    const char* name; // 方法名称
    const char* inputType; // 输入消息类型
    const char* outputType; // 输出消息类型
    int clientStreaming; // 是否客户端流式
    int serverStreaming; // 是否服务端流式
} MethodInfo;

// 生成 import 语句
EXPORT char* GenerateImports();

// 生成 Service 定义
EXPORT char* GenerateServiceDefinition(
    const char* serviceName,
    const char* packageName,
    int methodCount,
    const MethodInfo* methods
);

// 释放动态库分配的内存
EXPORT void FreeGeneratedString(char* str);

#ifdef __cplusplus
}
#endif

#endif //OHOS_GRPC_NODE_PROTOBUF_GRPC_H
