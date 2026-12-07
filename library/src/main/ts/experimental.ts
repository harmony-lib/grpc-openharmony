/*
 * Copyright (c) 2024 Shenzhen Kaihong Digital Industry Development Co., Ltd.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * Experimental API surface for @ohos/grpc 2.x.
 * The resolver / load-balancer / subchannel / filter / picker extensions of
 * the pure-TS transport are gone: name resolution, load balancing and
 * connection management are handled natively by the gRPC C core.
 */

export { trace, log } from './logging';
export { GrpcUri, uriToString, splitHostPort, HostPort } from './uri-parser';
export { Duration, durationToMs, parseDuration } from './duration';
export { BackoffTimeout } from './backoff-timeout';
export { Call as CallStream } from './call-interface';
export { registerAdminService } from './admin';
export {
  createServerCredentialsWithInterceptors,
  createCertificateProviderServerCredentials,
} from './server-credentials';
export {
  CaCertificateUpdate,
  CaCertificateUpdateListener,
  IdentityCertificateUpdate,
  IdentityCertificateUpdateListener,
  CertificateProvider,
  FileWatcherCertificateProvider,
  FileWatcherCertificateProviderConfig,
} from './certificate-provider';
export { createCertificateProviderChannelCredentials } from './channel-credentials';