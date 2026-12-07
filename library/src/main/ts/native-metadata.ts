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

import buffer from '@ohos.buffer';
import { Buffer, bufferToUint8Array, uint8ArrayToArrayBuffer } from './wrapper/buffer';
import { Metadata, MetadataValue } from './metadata';
import { getErrorMessage } from './error';
import { log } from './logging';
import { LogVerbosity } from './constants';

/**
 * @internal Metadata in the form used by the native bridge: two parallel
 * arrays with one element per entry (repeated keys preserved). Values of
 * `-bin` keys are raw bytes, so no base64 encoding is needed.
 */
export interface NativeMetadataEntries {
  keys: string[];
  values: Array<string | Uint8Array>;
}

/** @internal Converts a Metadata object into the native bridge form. */
export function metadataToNativeEntries(metadata: Metadata): NativeMetadataEntries {
  const entries: { [key: string]: MetadataValue[] } = metadata.toJSON();
  const keys: string[] = [];
  const values: Array<string | Uint8Array> = [];
  const names = Object.keys(entries);
  for (const key of names) {
    for (const value of entries[key]) {
      keys.push(key);
      let entry: string | Uint8Array;
      if (buffer.isBuffer(value)) {
        entry = bufferToUint8Array(value as Buffer) as Uint8Array;
      } else {
        entry = value as string;
      }
      values.push(entry);
    }
  }
  return { keys, values };
}

/** @internal Builds a Metadata object from the native bridge form. */
export function metadataFromNativeEntries(entries: NativeMetadataEntries): Metadata {
  const result = new Metadata();
  const count = Math.min(entries.keys.length, entries.values.length);
  for (let i = 0; i < count; i++) {
    const key = entries.keys[i];
    const value = entries.values[i];
    try {
      if (typeof value === 'string') {
        result.add(key, value);
      } else {
        result.add(key, buffer.from(uint8ArrayToArrayBuffer(value)));
      }
    } catch (error) {
      const message = `Failed to add metadata entry ${key}. ${getErrorMessage(
        error
      )}. For more information see https://github.com/grpc/grpc-node/issues/1173`;
      log(LogVerbosity.ERROR, message);
    }
  }
  return result;
}
