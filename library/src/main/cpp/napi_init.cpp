/**
 * @file napi_init.cpp
 * @brief NAPI 模块入口：注册 grpc_napi 模块（libgrpc_napi.so），
 *        所有导出函数由 grpc_napi.cpp 中的 RegisterGrpcCoreNapi() 定义。
 */

#include "napi/native_api.h"

// Defined in grpc_napi.cpp: defines all grpcChannel*/grpcCall* exports.
void RegisterGrpcCoreNapi(napi_env env, napi_value exports);

static napi_value Init(napi_env env, napi_value exports)
{
    RegisterGrpcCoreNapi(env, exports);
    return exports;
}

EXTERN_C_START
static napi_module g_module = {
    .nm_version = 1,
    .nm_flags = 0,
    .nm_filename = nullptr,
    .nm_register_func = Init,
    .nm_modname = "grpc_napi",
    .nm_priv = nullptr,
    .reserved = {nullptr},
};

extern "C" __attribute__((constructor)) void RegisterGrpcNapiModule(void)
{
    napi_module_register(&g_module);
}
EXTERN_C_END
