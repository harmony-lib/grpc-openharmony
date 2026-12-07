/*
 * Copyright 2024 gRPC authors.
 *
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
 *
 */

import {
  EmitterAugmentation0,
  EmitterAugmentation1,
} from './events';

/* eslint-disable @typescript-eslint/no-explicit-any */

export type WriteCallback = (error: Error | null | undefined) => void;

/**
 * Object-mode readable surface. Upstream extends Node's `Readable`; on
 * OpenHarmony the stream members gRPC users rely on are provided directly:
 * `read()`, `pause()`, `resume()`, `isPaused()`, `destroy()` and the
 * `data` / `end` / `error` / `close` events. `pipe()` and the text-encoding
 * helpers do not apply to object-mode streams and are not provided.
 */
export type ObjectReadable<T> = {
  read(size?: number): T;
  pause(): ObjectReadable<T>;
  resume(): ObjectReadable<T>;
  isPaused(): boolean;
  destroy(error?: Error): ObjectReadable<T>;
} & EmitterAugmentation1<'data', T> &
  EmitterAugmentation0<'end'> &
  EmitterAugmentation0<'close'> &
  EmitterAugmentation1<'error', Error>;

/**
 * Object-mode writable surface (Node.js stream.Writable-like). `end()`
 * returns the stream, as Node's does.
 */
export type ObjectWritable<T> = {
  write(chunk: T, cb?: WriteCallback): boolean;
  write(chunk: T, encoding?: any, cb?: WriteCallback): boolean;
  end(cb?: WriteCallback): ObjectWritable<T>;
  end(chunk: T, cb?: WriteCallback): ObjectWritable<T>;
  end(chunk: T, encoding?: any, cb?: WriteCallback): ObjectWritable<T>;
  destroy(error?: Error): ObjectWritable<T>;
} & EmitterAugmentation0<'finish'> &
  EmitterAugmentation0<'end'> &
  EmitterAugmentation0<'close'> &
  EmitterAugmentation1<'error', Error>;
