/*
 * Copyright (C) 2025 Huawei Device Co., Ltd.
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

import hilog from '@ohos.hilog';

/**
 * Compatibility logger kept from @ohos/grpc 1.x so existing demo/app code
 * continues to work. Moved out of the removed ets/http2 layer.
 */
export class LogUtils {
  private _logOpen: boolean = false;
  public static readonly TAG: string = 'grpc:js';
  private static instance: LogUtils;
  public static readonly DOMAIN: number = 0xd002220;

  private constructor() {}

  public static getInstance() {
    if (!LogUtils.instance) {
      LogUtils.instance = new LogUtils();
    }
    return LogUtils.instance;
  }

  public set logOpen(value: boolean) {
    this._logOpen = value;
  }

  public get logOpen(): boolean {
    return this._logOpen;
  }

  LOGI(message: string, ...args: Object[]) {
    if (!this._logOpen) {
      return;
    }
    hilog.info(LogUtils.DOMAIN, LogUtils.TAG, '%{public}s', message);
  }

  debug(message: string, ...args: Object[]) {
    if (!this._logOpen) {
      return;
    }
    hilog.debug(LogUtils.DOMAIN, LogUtils.TAG, '%{public}s', message);
  }

  info(message: string, ...args: Object[]) {
    if (!this._logOpen) {
      return;
    }
    hilog.info(LogUtils.DOMAIN, LogUtils.TAG, '%{public}s', message);
  }

  warn(message: string, ...args: Object[]) {
    if (!this._logOpen) {
      return;
    }
    hilog.warn(LogUtils.DOMAIN, LogUtils.TAG, '%{public}s', message);
  }

  error(message: string, ...args: Object[]) {
    if (!this._logOpen) {
      return;
    }
    hilog.error(LogUtils.DOMAIN, LogUtils.TAG, '%{public}s', message);
  }
}