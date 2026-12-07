//
// Created on 2026/6/1.
//
// Node APIs are not fully supported. To solve the compilation error of the interface cannot be found,
// please include "napi/native_api.h".

#include "protobuf_grpc.h"
#include <cctype>
#include <sstream>
#include <cstring>
#include <string>
#include <vector>

// Helper: derive interface name from class name (e.g. "AddRequest" -> "IAddRequest",
// "calculation.AddRequest" -> "calculation.IAddRequest")
static std::string GetInterfaceName(const std::string& fullName) {
    size_t dotPos = fullName.rfind('.');
    if (dotPos == std::string::npos) {
        // No namespace: "AddRequest" -> "IAddRequest"
        return "I" + fullName;
    }
    // Has namespace: "calculation.AddRequest" -> "calculation.IAddRequest"
    return fullName.substr(0, dotPos + 1) + "I" + fullName.substr(dotPos + 1);
}

// Helper: fully qualified service name, "<package>.<Service>" or just "<Service>"
// when the proto file has no package (same rule as @grpc/proto-loader).
static std::string GetServicePath(const char* packageName, const char* serviceName) {
    std::string pkg(packageName ? packageName : "");
    std::string svc(serviceName ? serviceName : "");
    // Tolerate a leading '.' in either input
    while (!pkg.empty() && pkg[0] == '.') {
        pkg.erase(0, 1);
    }
    while (!svc.empty() && svc[0] == '.') {
        svc.erase(0, 1);
    }
    return pkg.empty() ? svc : pkg + "." + svc;
}

// ---------------------------------------------------------------------------
// camelCase: the method alias name. @grpc/proto-loader computes it with
// lodash.camelcase (originalName) and registers it on the client next to the
// method name from the proto, so the generated class exposes both as well.
// The helpers below follow lodash.camelcase@4.3.0 for ASCII identifiers.
// ---------------------------------------------------------------------------
static bool IsUpperChar(char c) { return c >= 'A' && c <= 'Z'; }
static bool IsLowerChar(char c) { return c >= 'a' && c <= 'z'; }
static bool IsDigitChar(char c) { return c >= '0' && c <= '9'; }
static bool IsAlphaNumChar(char c) { return IsUpperChar(c) || IsLowerChar(c) || IsDigitChar(c); }

// lodash `reHasUnicodeWord`, restricted to ASCII:
// [a-z][A-Z] | [A-Z]{2,}[a-z] | [0-9][a-zA-Z] | [a-zA-Z][0-9] | [^a-zA-Z0-9 ]
static bool NeedsCompoundSplit(const std::string& s) {
    const size_t n = s.size();
    for (size_t i = 0; i < n; i++) {
        const char c = s[i];
        if (!IsAlphaNumChar(c)) {
            return true;
        }
        if (i + 1 < n) {
            const char d = s[i + 1];
            if (IsLowerChar(c) && IsUpperChar(d)) {
                return true;
            }
            if (IsDigitChar(c) && !IsDigitChar(d)) {
                return true;
            }
            if (!IsDigitChar(c) && IsDigitChar(d)) {
                return true;
            }
            if (i + 2 < n && IsUpperChar(c) && IsUpperChar(d) && IsLowerChar(s[i + 2])) {
                return true;
            }
        }
    }
    return false;
}

// lodash `unicodeWords` (ASCII subset), tried in regex alternation order.
static std::vector<std::string> SplitWords(const std::string& s) {
    std::vector<std::string> words;
    const size_t n = s.size();
    if (!NeedsCompoundSplit(s)) {
        // lodash `asciiWords`: runs of alphanumeric characters
        size_t i = 0;
        while (i < n) {
            if (IsAlphaNumChar(s[i])) {
                size_t j = i;
                while (j < n && IsAlphaNumChar(s[j])) {
                    j++;
                }
                words.push_back(s.substr(i, j - i));
                i = j;
            } else {
                i++;
            }
        }
        return words;
    }
    // Whether the character at `pos` is a word break (anything but a letter or digit)
    auto isBreak = [&s, n](size_t pos) { return pos >= n || !IsAlphaNumChar(s[pos]); };
    auto push = [&words, &s](size_t from, size_t to) {
        if (to > from) {
            words.push_back(s.substr(from, to - from));
        }
    };
    size_t i = 0;
    while (i < n) {
        bool matched = false;
        // 1. [A-Z]? [a-z]+ (?= break | [A-Z] | end)
        {
            size_t k = i;
            if (k < n && IsUpperChar(s[k])) {
                k++;
            }
            const size_t lowerStart = k;
            while (k < n && IsLowerChar(s[k])) {
                k++;
            }
            if (k > lowerStart && (isBreak(k) || IsUpperChar(s[k]))) {
                push(i, k);
                i = k;
                matched = true;
            }
        }
        if (matched) {
            continue;
        }
        // 2. [A-Z]+ (?= break | [A-Z][a-z] | end)
        {
            size_t k = i;
            while (k < n && IsUpperChar(s[k])) {
                k++;
            }
            if (k > i && (isBreak(k) || (k + 1 < n && IsUpperChar(s[k]) && IsLowerChar(s[k + 1])))) {
                push(i, k);
                i = k;
                matched = true;
            } else if (k > i + 1 && IsLowerChar(s[k])) {
                // The regex backtracks [A-Z]+ by one character, leaving the last
                // uppercase letter for the [A-Z][a-z] lookahead ("HTTPServer").
                push(i, k - 1);
                i = k - 1;
                matched = true;
            }
        }
        if (matched) {
            continue;
        }
        // 3. [A-Z]? [a-z]+   4. [A-Z]+   5. [0-9]+
        {
            size_t k = i;
            if (k < n && IsUpperChar(s[k])) {
                k++;
            }
            const size_t lowerStart = k;
            while (k < n && IsLowerChar(s[k])) {
                k++;
            }
            if (k > lowerStart) {
                push(i, k);
                i = k;
                matched = true;
            } else {
                k = i;
                while (k < n && IsUpperChar(s[k])) {
                    k++;
                }
                if (k == i) {
                    while (k < n && IsDigitChar(s[k])) {
                        k++;
                    }
                }
                if (k > i) {
                    push(i, k);
                    i = k;
                    matched = true;
                }
            }
        }
        if (!matched) {
            // No alternative matches here: skip the character, like a /g regex scan
            i++;
        }
    }
    return words;
}

static std::string CamelCase(const char* name) {
    std::string result;
    const std::vector<std::string> words = SplitWords(std::string(name ? name : ""));
    for (size_t i = 0; i < words.size(); i++) {
        std::string word = words[i];
        for (char& c : word) {
            c = static_cast<char>(tolower(static_cast<unsigned char>(c)));
        }
        if (i > 0 && !word.empty()) {
            word[0] = static_cast<char>(toupper(static_cast<unsigned char>(word[0])));
        }
        result += word;
    }
    return result;
}

static std::string NormalizeTypeName(const char* type) {
    std::string name(type ? type : "");
    while (!name.empty() && name[0] == '.') {
        name.erase(0, 1);
    }
    return name;
}

extern "C" {
    // 生成 import 语句
    EXPORT char* GenerateImports() {
        std::ostringstream oss;
        oss << "import { grpc as grpc_1, ServiceDefinition } from '@ohos/grpc';\n";
        oss << "import buffer from '@ohos.buffer';\n";
        std::string result = oss.str();
        char* buf = new char[result.size() + 1];
        std::strcpy(buf, result.c_str());
        return buf;
    }

    // 生成 ServiceDefinition 常量
    static void GenerateServiceDefinitionConst(
        std::ostringstream& oss,
        const char* serviceName,
        const char* packageName,
        int methodCount,
        const MethodInfo* methods
    ) {
        const std::string servicePath = GetServicePath(packageName, serviceName);
        // One constant per service: several services may share a proto file (and
        // therefore one namespace), so the name has to be unique.
        oss << "  const _" << serviceName << "ServiceDef: ServiceDefinition = {\n";
        for (int i = 0; i < methodCount; ++i) {
            const MethodInfo& method = methods[i];
            std::string inType = NormalizeTypeName(method.inputType);
            std::string outType = NormalizeTypeName(method.outputType);
            std::string inIface = GetInterfaceName(inType);
            std::string outIface = GetInterfaceName(outType);

            oss << "    " << method.name << ": {\n";
            oss << "      path: '/" << servicePath << "/" << method.name << "',\n";
            oss << "      requestStream: " << (method.clientStreaming ? "true" : "false") << ",\n";
            oss << "      responseStream: " << (method.serverStreaming ? "true" : "false") << ",\n";
            oss << "      requestSerialize:    (msg: " << inIface << "): buffer.Buffer   => buffer.from(" << inType << ".encode(msg)),\n";
            oss << "      requestDeserialize:  (bytes: buffer.Buffer | ArrayBufferLike): " << inIface << " => " << inType << ".decode(bytes as ArrayBuffer)!,\n";
            oss << "      responseSerialize:   (msg: " << outIface << "): buffer.Buffer  => buffer.from(" << outType << ".encode(msg)),\n";
            oss << "      responseDeserialize: (bytes: buffer.Buffer | ArrayBufferLike): " << outIface << " => " << outType << ".decode(bytes as ArrayBuffer)!\n";
            oss << "    }";
            if (i < methodCount - 1) {
                oss << ",";
            }
            oss << "\n";
        }
        oss << "  };\n\n";
    }

    // 生成单个方法的全部重载。baseMethod 是运行时基类上的方法名（即 proto 中的方法名），
    // methodName 是对外暴露的名字（原型方法名或其小驼峰别名）。
    static void GenerateMethod(
        std::ostringstream& oss,
        const MethodInfo& method,
        const std::string& methodName,
        const std::string& baseMethod
    ) {
        std::string inType = NormalizeTypeName(method.inputType);
        std::string outType = NormalizeTypeName(method.outputType);
        std::string inIface = GetInterfaceName(inType);
        const std::string cb = "grpc_1.requestCallback<" + outType + ">";

        if (!method.clientStreaming && !method.serverStreaming) {
            // Unary: the four argument forms accepted by grpc-js
            //   (argument, metadata, options, callback)
            //   (argument, metadata, callback)
            //   (argument, options, callback)
            //   (argument, callback)
            oss << "\n";
            oss << "    " << methodName << "(\n";
            oss << "      request: " << inIface << ",\n";
            oss << "      metadata: grpc_1.Metadata,\n";
            oss << "      options: grpc_1.CallOptions,\n";
            oss << "      callback: " << cb << "\n";
            oss << "    ): grpc_1.ClientUnaryCall;\n";
            oss << "    " << methodName << "(\n";
            oss << "      request: " << inIface << ",\n";
            oss << "      metadata: grpc_1.Metadata,\n";
            oss << "      callback: " << cb << "\n";
            oss << "    ): grpc_1.ClientUnaryCall;\n";
            oss << "    " << methodName << "(\n";
            oss << "      request: " << inIface << ",\n";
            oss << "      options: grpc_1.CallOptions,\n";
            oss << "      callback: " << cb << "\n";
            oss << "    ): grpc_1.ClientUnaryCall;\n";
            oss << "    " << methodName << "(\n";
            oss << "      request: " << inIface << ",\n";
            oss << "      callback: " << cb << "\n";
            oss << "    ): grpc_1.ClientUnaryCall;\n";
            oss << "    " << methodName << "(\n";
            oss << "      request: " << inIface << ",\n";
            oss << "      metadata?: grpc_1.Metadata | grpc_1.CallOptions | " << cb << ",\n";
            oss << "      options?: grpc_1.CallOptions | " << cb << ",\n";
            oss << "      callback?: " << cb << "\n";
            oss << "    ): grpc_1.ClientUnaryCall {\n";
            oss << "      return super." << baseMethod << "(request, metadata, options, callback);\n";
            oss << "    }\n";
        } else if (!method.clientStreaming && method.serverStreaming) {
            // Server streaming: (request, metadata?, options?) / (request, options?)
            oss << "\n";
            oss << "    " << methodName << "(\n";
            oss << "      request: " << inIface << ",\n";
            oss << "      metadata: grpc_1.Metadata,\n";
            oss << "      options?: grpc_1.CallOptions\n";
            oss << "    ): grpc_1.ClientReadableStream<" << outType << ">;\n";
            oss << "    " << methodName << "(\n";
            oss << "      request: " << inIface << ",\n";
            oss << "      options?: grpc_1.CallOptions\n";
            oss << "    ): grpc_1.ClientReadableStream<" << outType << ">;\n";
            oss << "    " << methodName << "(\n";
            oss << "      request: " << inIface << ",\n";
            oss << "      metadata?: grpc_1.Metadata | grpc_1.CallOptions,\n";
            oss << "      options?: grpc_1.CallOptions\n";
            oss << "    ): grpc_1.ClientReadableStream<" << outType << "> {\n";
            oss << "      return super." << baseMethod << "(request, metadata, options);\n";
            oss << "    }\n";
        } else if (method.clientStreaming && !method.serverStreaming) {
            // Client streaming: (callback) / (metadata, callback) /
            // (options, callback) / (metadata, options, callback)
            oss << "\n";
            oss << "    " << methodName << "(\n";
            oss << "      metadata: grpc_1.Metadata,\n";
            oss << "      options: grpc_1.CallOptions,\n";
            oss << "      callback: " << cb << "\n";
            oss << "    ): grpc_1.ClientWritableStream<" << inType << ">;\n";
            oss << "    " << methodName << "(\n";
            oss << "      metadata: grpc_1.Metadata,\n";
            oss << "      callback: " << cb << "\n";
            oss << "    ): grpc_1.ClientWritableStream<" << inType << ">;\n";
            oss << "    " << methodName << "(\n";
            oss << "      options: grpc_1.CallOptions,\n";
            oss << "      callback: " << cb << "\n";
            oss << "    ): grpc_1.ClientWritableStream<" << inType << ">;\n";
            oss << "    " << methodName << "(\n";
            oss << "      callback: " << cb << "\n";
            oss << "    ): grpc_1.ClientWritableStream<" << inType << ">;\n";
            oss << "    " << methodName << "(\n";
            oss << "      metadata?: grpc_1.Metadata | grpc_1.CallOptions | " << cb << ",\n";
            oss << "      options?: grpc_1.CallOptions | " << cb << ",\n";
            oss << "      callback?: " << cb << "\n";
            oss << "    ): grpc_1.ClientWritableStream<" << inType << "> {\n";
            oss << "      return super." << baseMethod << "(metadata, options, callback);\n";
            oss << "    }\n";
        } else {
            // Duplex streaming: (metadata?, options?) / (options?)
            oss << "\n";
            oss << "    " << methodName << "(\n";
            oss << "      metadata: grpc_1.Metadata,\n";
            oss << "      options?: grpc_1.CallOptions\n";
            oss << "    ): grpc_1.ClientDuplexStream<" << inType << ", " << outType << ">;\n";
            oss << "    " << methodName << "(\n";
            oss << "      options?: grpc_1.CallOptions\n";
            oss << "    ): grpc_1.ClientDuplexStream<" << inType << ", " << outType << ">;\n";
            oss << "    " << methodName << "(\n";
            oss << "      metadata?: grpc_1.Metadata | grpc_1.CallOptions,\n";
            oss << "      options?: grpc_1.CallOptions\n";
            oss << "    ): grpc_1.ClientDuplexStream<" << inType << ", " << outType << "> {\n";
            oss << "      return super." << baseMethod << "(metadata, options);\n";
            oss << "    }\n";
        }
    }

    // The camelCase alias of a method is only emitted when it differs from the
    // method name and does not clash with another method of the same service
    // or with a method inherited from grpc.Client.
    static bool IsClientBaseMember(const std::string& name) {
        static const char* const kClientMembers[] = {
            "constructor",
            "close",
            "getChannel",
            "waitForReady",
            "makeUnaryRequest",
            "makeClientStreamRequest",
            "makeServerStreamRequest",
            "makeBidiStreamRequest",
        };
        for (const char* member : kClientMembers) {
            if (name == member) {
                return true;
            }
        }
        return false;
    }

    static std::string ResolveAliasName(
        const std::string& methodName,
        int methodCount,
        const MethodInfo* methods
    ) {
        std::string alias = CamelCase(methodName.c_str());
        if (alias.empty() || alias == methodName) {
            return "";
        }
        for (int i = 0; i < methodCount; ++i) {
            if (alias == methods[i].name) {
                return "";
            }
        }
        if (IsClientBaseMember(alias)) {
            return "";
        }
        return alias;
    }

    // 生成 Service 定义
    EXPORT char* GenerateServiceDefinition(
        const char* serviceName,
        const char* packageName,
        int methodCount,
        const MethodInfo* methods
    ) {
        std::ostringstream oss;

        // 1. 生成 ServiceDefinition 常量
        GenerateServiceDefinitionConst(oss, serviceName, packageName, methodCount, methods);

        // 2. 生成 Client 基类
        oss << "  const _" << serviceName
            << "ClientBase = grpc_1.makeGenericClientConstructor(_" << serviceName
            << "ServiceDef, '" << serviceName << "', undefined);\n\n";
        // 3. 生成 Client 类
        oss << "  export class " << serviceName << "Client extends _" << serviceName << "ClientBase {\n";
        oss << "    constructor(\n";
        oss << "      address: string,\n";
        oss << "      credentials: grpc_1.ChannelCredentials,\n";
        oss << "      options?: Partial<grpc_1.ChannelOptions>\n";
        oss << "    ) {\n";
        oss << "      super(address, credentials, options);\n";
        oss << "    }\n";
        for (int i = 0; i < methodCount; ++i) {
            const MethodInfo& method = methods[i];
            const std::string name(method.name);
            GenerateMethod(oss, method, name, name);
        }
        for (int i = 0; i < methodCount; ++i) {
            const MethodInfo& method = methods[i];
            const std::string name(method.name);
            const std::string alias = ResolveAliasName(name, methodCount, methods);
            if (!alias.empty()) {
                GenerateMethod(oss, method, alias, name);
            } else if (CamelCase(name.c_str()) != name) {
                oss << "\n    // The lowerCamelCase name '" << CamelCase(name.c_str())
                    << "' is not generated for " << name
                    << ": it would shadow an existing method.\n";
            }
        }
        oss << "  }";
        std::string result = oss.str();
        char* buf = new char[result.size() + 1];
        std::strcpy(buf, result.c_str());
        return buf;
    }

    // 释放内存
    EXPORT void FreeGeneratedString(char* str) {
        if (str) {
            delete[] str;
        }
    }
} // extern "C"
