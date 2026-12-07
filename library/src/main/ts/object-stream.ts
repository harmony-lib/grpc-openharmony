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

import {
  EmitterAugmentation0,
  EmitterAugmentation1,
} from './events';

/* eslint-disable @typescript-eslint/no-explicit-any */

export type WriteCallback = (error?: Error | null) => void;

/**
 * Object-mode readable surface (Node.js stream.Readable-like).
 * In 2.x this no longer extends the @kit.ArkTS byte-stream types: the gRPC
 * streams are object streams backed by a real multi-listener EventEmitter.
 */
export type ObjectReadable<T> = {
  read(size?: number): T | null;
  destroy(error?: Error): void;
} & EmitterAugmentation1<'data', T> &
  EmitterAugmentation0<'end'> &
  EmitterAugmentation0<'close'> &
  EmitterAugmentation1<'error', Error>;

/**
 * Object-mode writable surface (Node.js stream.Writable-like).
 */
export type ObjectWritable<T> = {
  write(chunk: T, cb?: WriteCallback): boolean;
  write(chunk: T, encoding?: any, cb?: WriteCallback): boolean;
  end(cb?: WriteCallback): void;
  end(chunk: T, cb?: WriteCallback): void;
  end(chunk: T, encoding?: any, cb?: WriteCallback): void;
  destroy(error?: Error): void;
} & EmitterAugmentation0<'finish'> &
  EmitterAugmentation0<'end'> &
  EmitterAugmentation0<'close'> &
  EmitterAugmentation1<'error', Error>;