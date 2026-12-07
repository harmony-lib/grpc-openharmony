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

import { LogVerbosity } from './constants';
import hilog from '@ohos.hilog';

const HILOG_DOMAIN = 0x8691;
const HILOG_TAG = 'ohos_grpc';

/** Minimal console-like logger interface (upstream parity). */
export interface Console {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error: (message?: any, ...optionalParams: any[]) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  info: (message?: any, ...optionalParams: any[]) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  debug: (message?: any, ...optionalParams: any[]) => void;
}

const DEFAULT_LOGGER: Partial<Console> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error: (message?: any, ...optionalParams: any[]) => {
    hilog.error(HILOG_DOMAIN, HILOG_TAG, '%{public}s', formatArgs(message, optionalParams));
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  info: (message?: any, ...optionalParams: any[]) => {
    hilog.info(HILOG_DOMAIN, HILOG_TAG, '%{public}s', formatArgs(message, optionalParams));
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  debug: (message?: any, ...optionalParams: any[]) => {
    hilog.debug(HILOG_DOMAIN, HILOG_TAG, '%{public}s', formatArgs(message, optionalParams));
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function formatArgs(message: any, optionalParams: any[]): string {
  const parts = [String(message)];
  for (const p of optionalParams) {
    parts.push(typeof p === 'object' ? safeStringify(p) : String(p));
  }
  return parts.join(' ');
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function safeStringify(value: any): string {
  try {
    return JSON.stringify(value);
  } catch (e) {
    return String(value);
  }
}

let _logger: Partial<Console> = DEFAULT_LOGGER;
let _logVerbosity: LogVerbosity = LogVerbosity.ERROR;

export const getLogger = (): Partial<Console> => {
  return _logger;
};

export const setLogger = (logger: Partial<Console>): void => {
  _logger = logger;
};

export const setLoggerVerbosity = (verbosity: LogVerbosity): void => {
  _logVerbosity = verbosity;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const log = (severity: LogVerbosity, ...args: any[]): void => {
  let logFunction: typeof DEFAULT_LOGGER.error;
  if (severity >= _logVerbosity) {
    switch (severity) {
      case LogVerbosity.DEBUG:
        logFunction = _logger.debug;
        break;
      case LogVerbosity.INFO:
        logFunction = _logger.info;
        break;
      case LogVerbosity.ERROR:
        logFunction = _logger.error;
        break;
    }
    /* Fall back to _logger.error when other methods are not available for
     * compatibility with older behavior that always logged to _logger.error */
    if (!logFunction) {
      logFunction = _logger.error;
    }
    if (logFunction) {
      logFunction.bind(_logger)(...args);
    }
  }
};

/**
 * Tracers are enabled programmatically via registerTracer / setLoggerVerbosity.
 * (The 1.x GRPC_TRACE environment variables are not available on OpenHarmony.)
 */
const enabledTracers = new Set<string>();

export function registerTracer(tracer: string): void {
  enabledTracers.add(tracer);
}

export function trace(
  severity: LogVerbosity,
  tracer: string,
  text: string
): void {
  if (isTracerEnabled(tracer)) {
    log(severity, tracer + ' - ' + text);
  }
}

export function isTracerEnabled(tracer: string): boolean {
  return enabledTracers.has('all') || enabledTracers.has(tracer);
}