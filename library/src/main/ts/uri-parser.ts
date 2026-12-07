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
 * Host/port helpers, mirroring the upstream uri-parser functions that the
 * client-side code needs (the full URI parser belongs to the name resolver,
 * which is implemented by the gRPC C core here).
 */
export interface HostPort {
  host: string;
  port?: number;
}

const NUMBER_REGEX = /^\d+$/;

export function splitHostPort(path: string): HostPort | null {
  if (path.startsWith('[')) {
    const hostEnd = path.indexOf(']');
    if (hostEnd === -1) {
      return null;
    }
    const host = path.substring(1, hostEnd);
    /* Only an IPv6 address should be in bracketed notation, and an IPv6
     * address should have at least one colon */
    if (host.indexOf(':') === -1) {
      return null;
    }
    if (path.length > hostEnd + 1) {
      if (path[hostEnd + 1] === ':') {
        const portString = path.substring(hostEnd + 2);
        if (NUMBER_REGEX.test(portString)) {
          return {
            host: host,
            port: +portString,
          };
        } else {
          return null;
        }
      } else {
        return null;
      }
    } else {
      return {
        host,
      };
    }
  }
  /* IPv6 host addresses should be in bracketed notation */
  if (path.indexOf(':') === -1) {
    return {
      host: path,
    };
  }
  const splitPath = path.split(':');
  /* Exactly one colon means this is host:port */
  if (splitPath.length === 2 && NUMBER_REGEX.test(splitPath[1])) {
    return {
      host: splitPath[0],
      port: +splitPath[1],
    };
  }
  return null;
}

/**
 * Extracts the service name from a gRPC method path (e.g.
 * "/package.Service/Method" -> "package.Service"). Mirrors upstream.
 */
export function extractServiceName(methodName: string): string {
  const firstSlashIndex = methodName.indexOf('/');
  if (firstSlashIndex === -1) {
    return '';
  }
  const secondSlashIndex = methodName.indexOf('/', firstSlashIndex + 1);
  if (secondSlashIndex === -1) {
    return methodName.substring(firstSlashIndex + 1);
  }
  return methodName.substring(firstSlashIndex + 1, secondSlashIndex);
}

/**
 * Computes the service URL used by call credentials (e.g.
 * "https://hostname/serviceName"). Mirrors upstream computeServiceUrl.
 */
export function computeServiceUrl(host: string, methodName: string): string {
  const serviceName = extractServiceName(methodName);
  const hostname = splitHostPort(host)?.host ?? 'localhost';
  return `https://${hostname}/${serviceName}`;
}
