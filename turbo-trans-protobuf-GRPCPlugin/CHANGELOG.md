## Unreleased

- Unary methods generate all four argument forms accepted by grpc-js: `(request, callback)`,
  `(request, metadata, callback)`, `(request, options, callback)` and
  `(request, metadata, options, callback)`. Previously `CallOptions` could not be passed.
- Every method is also generated under its lowerCamelCase name (`lodash.camelcase`, the same
  rule `@grpc/proto-loader` uses for `originalName`), e.g. `ListHistory` / `listHistory`.
  An alias is skipped when it would shadow another method or a method of `grpc.Client`.
- Several services in one proto file no longer produce a duplicate `serviceDef` constant.
- The method path no longer starts with `/.` when the proto file has no package.

## 1.0.0

- Support for generating @ohos/grpc client binding code using turbo-trans-protobuf
