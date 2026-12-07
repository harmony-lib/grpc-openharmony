# the minimum version of CMake.
cmake_minimum_required(VERSION 3.16)
project(grpc_harmony_napi)

set(GRPC_DIR  ${CMAKE_CURRENT_SOURCE_DIR}/thirdparty/grpc)
set(ABSL_DIR  ${GRPC_DIR}/third_party/abseil-cpp/absl)

add_library(library SHARED
    napi_init.cpp
    napi/napi_bridge.cpp
    core/grpc_metadata.cpp
    core/grpc_credentials.cpp
    core/grpc_interceptor.cpp
    core/grpc_channel.cpp
    core/grpc_call.cpp
    core/grpc_stream.cpp
    core/grpc_client.cpp
    # v2 gRPC C-core bridge (@ohos/grpc-style client facade)
    grpc_core.cpp
    grpc_napi.cpp
)

target_include_directories(library PRIVATE
    ${GRPC_DIR}/include
)

# Use --start-group / --end-group so the linker makes multiple passes over the
# static archives and resolves all circular dependencies in one shot.
target_link_libraries(library PRIVATE
    -Wl,--start-group

    # ── gRPC C core (full – with TLS/BoringSSL) ──────────────────────────
    ${GRPC_DIR}/libgrpc.a
    ${GRPC_DIR}/libgpr.a
    ${GRPC_DIR}/libaddress_sorting.a

    # ── BoringSSL (required by libgrpc for TLS) ──────────────────────────
    ${GRPC_DIR}/third_party/boringssl-with-bazel/libssl.a
    ${GRPC_DIR}/third_party/boringssl-with-bazel/libcrypto.a

    # ── upb (micro protobuf, used internally by gRPC) ─────────────────────
    ${GRPC_DIR}/libupb_base_lib.a
    ${GRPC_DIR}/libupb_mem_lib.a
    ${GRPC_DIR}/libupb_message_lib.a
    ${GRPC_DIR}/libupb_mini_table_lib.a
    ${GRPC_DIR}/libupb_wire_lib.a
    ${GRPC_DIR}/libupb_hash_lib.a
    ${GRPC_DIR}/libupb_json_lib.a
    ${GRPC_DIR}/libupb_lex_lib.a
    ${GRPC_DIR}/libupb_mini_descriptor_lib.a
    ${GRPC_DIR}/libupb_reflection_lib.a
    ${GRPC_DIR}/libupb_textformat_lib.a
    ${GRPC_DIR}/libutf8_range_lib.a

    # ── Abseil ────────────────────────────────────────────────────────────
    ${ABSL_DIR}/base/libabsl_base.a
    ${ABSL_DIR}/base/libabsl_log_severity.a
    ${ABSL_DIR}/base/libabsl_malloc_internal.a
    ${ABSL_DIR}/base/libabsl_poison.a
    ${ABSL_DIR}/base/libabsl_raw_logging_internal.a
    ${ABSL_DIR}/base/libabsl_scoped_set_env.a
    ${ABSL_DIR}/base/libabsl_spinlock_wait.a
    ${ABSL_DIR}/base/libabsl_strerror.a
    ${ABSL_DIR}/base/libabsl_throw_delegate.a
    ${ABSL_DIR}/base/libabsl_tracing_internal.a
    ${ABSL_DIR}/container/libabsl_hashtablez_sampler.a
    ${ABSL_DIR}/container/libabsl_raw_hash_set.a
    ${ABSL_DIR}/crc/libabsl_crc32c.a
    ${ABSL_DIR}/crc/libabsl_crc_cord_state.a
    ${ABSL_DIR}/crc/libabsl_crc_cpu_detect.a
    ${ABSL_DIR}/crc/libabsl_crc_internal.a
    ${ABSL_DIR}/debugging/libabsl_debugging_internal.a
    ${ABSL_DIR}/debugging/libabsl_decode_rust_punycode.a
    ${ABSL_DIR}/debugging/libabsl_demangle_internal.a
    ${ABSL_DIR}/debugging/libabsl_demangle_rust.a
    ${ABSL_DIR}/debugging/libabsl_examine_stack.a
    ${ABSL_DIR}/debugging/libabsl_failure_signal_handler.a
    ${ABSL_DIR}/debugging/libabsl_leak_check.a
    ${ABSL_DIR}/debugging/libabsl_stacktrace.a
    ${ABSL_DIR}/debugging/libabsl_symbolize.a
    ${ABSL_DIR}/debugging/libabsl_utf8_for_code_point.a
    ${ABSL_DIR}/flags/libabsl_flags_commandlineflag.a
    ${ABSL_DIR}/flags/libabsl_flags_commandlineflag_internal.a
    ${ABSL_DIR}/flags/libabsl_flags_config.a
    ${ABSL_DIR}/flags/libabsl_flags_internal.a
    ${ABSL_DIR}/flags/libabsl_flags_marshalling.a
    ${ABSL_DIR}/flags/libabsl_flags_parse.a
    ${ABSL_DIR}/flags/libabsl_flags_private_handle_accessor.a
    ${ABSL_DIR}/flags/libabsl_flags_program_name.a
    ${ABSL_DIR}/flags/libabsl_flags_reflection.a
    ${ABSL_DIR}/flags/libabsl_flags_usage.a
    ${ABSL_DIR}/flags/libabsl_flags_usage_internal.a
    ${ABSL_DIR}/hash/libabsl_city.a
    ${ABSL_DIR}/hash/libabsl_hash.a
    ${ABSL_DIR}/hash/libabsl_low_level_hash.a
    ${ABSL_DIR}/log/libabsl_die_if_null.a
    ${ABSL_DIR}/log/libabsl_log_flags.a
    ${ABSL_DIR}/log/libabsl_log_globals.a
    ${ABSL_DIR}/log/libabsl_log_initialize.a
    ${ABSL_DIR}/log/libabsl_log_internal_check_op.a
    ${ABSL_DIR}/log/libabsl_log_internal_conditions.a
    ${ABSL_DIR}/log/libabsl_log_internal_fnmatch.a
    ${ABSL_DIR}/log/libabsl_log_internal_format.a
    ${ABSL_DIR}/log/libabsl_log_internal_globals.a
    ${ABSL_DIR}/log/libabsl_log_internal_log_sink_set.a
    ${ABSL_DIR}/log/libabsl_log_internal_message.a
    ${ABSL_DIR}/log/libabsl_log_internal_nullguard.a
    ${ABSL_DIR}/log/libabsl_log_internal_proto.a
    ${ABSL_DIR}/log/libabsl_log_internal_structured_proto.a
    ${ABSL_DIR}/log/libabsl_log_sink.a
    ${ABSL_DIR}/log/libabsl_vlog_config_internal.a
    ${ABSL_DIR}/numeric/libabsl_int128.a
    ${ABSL_DIR}/profiling/libabsl_exponential_biased.a
    ${ABSL_DIR}/profiling/libabsl_periodic_sampler.a
    ${ABSL_DIR}/random/libabsl_random_distributions.a
    ${ABSL_DIR}/random/libabsl_random_internal_distribution_test_util.a
    ${ABSL_DIR}/random/libabsl_random_internal_entropy_pool.a
    ${ABSL_DIR}/random/libabsl_random_internal_platform.a
    ${ABSL_DIR}/random/libabsl_random_internal_randen.a
    ${ABSL_DIR}/random/libabsl_random_internal_randen_hwaes.a
    ${ABSL_DIR}/random/libabsl_random_internal_randen_hwaes_impl.a
    ${ABSL_DIR}/random/libabsl_random_internal_randen_slow.a
    ${ABSL_DIR}/random/libabsl_random_internal_seed_material.a
    ${ABSL_DIR}/random/libabsl_random_seed_gen_exception.a
    ${ABSL_DIR}/random/libabsl_random_seed_sequences.a
    ${ABSL_DIR}/status/libabsl_status.a
    ${ABSL_DIR}/status/libabsl_statusor.a
    ${ABSL_DIR}/strings/libabsl_cord.a
    ${ABSL_DIR}/strings/libabsl_cord_internal.a
    ${ABSL_DIR}/strings/libabsl_cordz_functions.a
    ${ABSL_DIR}/strings/libabsl_cordz_handle.a
    ${ABSL_DIR}/strings/libabsl_cordz_info.a
    ${ABSL_DIR}/strings/libabsl_cordz_sample_token.a
    ${ABSL_DIR}/strings/libabsl_str_format_internal.a
    ${ABSL_DIR}/strings/libabsl_string_view.a
    ${ABSL_DIR}/strings/libabsl_strings.a
    ${ABSL_DIR}/strings/libabsl_strings_internal.a
    ${ABSL_DIR}/synchronization/libabsl_graphcycles_internal.a
    ${ABSL_DIR}/synchronization/libabsl_kernel_timeout_internal.a
    ${ABSL_DIR}/synchronization/libabsl_synchronization.a
    ${ABSL_DIR}/time/libabsl_civil_time.a
    ${ABSL_DIR}/time/libabsl_time.a
    ${ABSL_DIR}/time/libabsl_time_zone.a

    # ── c-ares (async DNS) ────────────────────────────────────────────────
    ${GRPC_DIR}/third_party/cares/cares/src/lib/libcares.a

    # ── RE2 ───────────────────────────────────────────────────────────────
    ${GRPC_DIR}/third_party/re2/libre2.a

    # ── zlib ──────────────────────────────────────────────────────────────
    ${GRPC_DIR}/third_party/zlib/libz.a

    -Wl,--end-group
)

target_link_libraries(library PUBLIC
    libace_napi.z.so
    libhilog_ndk.z.so
)

