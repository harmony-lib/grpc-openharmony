cmake_minimum_required(VERSION 3.5)
project(protoc_arkts_grpc)
set(CMAKE_CXX_STANDARD 17)

# Windows 下静态链接运行时，避免分发后依赖第三方运行时 DLL
if(WIN32)
    if(CMAKE_CXX_COMPILER_ID STREQUAL "GNU" OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
        # MinGW GCC 及 Clang (MinGW target): 静态链接 libgcc / libstdc++
        link_libraries(-static-libgcc -static-libstdc++)
    endif()
endif()

add_library(protoc_arkts_grpc SHARED ./src/protobuf_grpc.cpp)

# 输出目录统一到 build
set(OUTPUT_DIR ${CMAKE_CURRENT_SOURCE_DIR}/build)
set(CMAKE_RUNTIME_OUTPUT_DIRECTORY ${OUTPUT_DIR})
set(CMAKE_LIBRARY_OUTPUT_DIRECTORY ${OUTPUT_DIR})
set(CMAKE_ARCHIVE_OUTPUT_DIRECTORY ${OUTPUT_DIR})

# Windows 下默认不添加 lib 前缀，强制设置以生成 libproto_arkts_grpc.dll
set_target_properties(protoc_arkts_grpc PROPERTIES
    PREFIX "lib"
    RUNTIME_OUTPUT_DIRECTORY ${OUTPUT_DIR}
    LIBRARY_OUTPUT_DIRECTORY ${OUTPUT_DIR}
    ARCHIVE_OUTPUT_DIRECTORY ${OUTPUT_DIR}
)