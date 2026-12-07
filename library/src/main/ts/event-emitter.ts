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
import { getErrorMessage } from './error';
import { log } from './logging';

/**
 * A minimal Node.js-compatible EventEmitter implementation for ArkTS.
 * Unlike the legacy ManagerMap-based single-callback maps, this supports
 * multiple listeners per event, once(), removeListener(), etc.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ListenerFn = (...args: any[]) => void;

interface ListenerEntry {
  fn: ListenerFn;
  once: boolean;
}

/**
 * The EventEmitter members shared by call objects (Node.js EventEmitter
 * parity on OpenHarmony), with the usual string-event signatures; the
 * typed event overloads are added by the call / stream types.
 */
export interface EventEmitterMethods {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(event: string | symbol, listener: (...args: any[]) => void): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addListener(event: string | symbol, listener: (...args: any[]) => void): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  once(event: string | symbol, listener: (...args: any[]) => void): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prependListener(event: string | symbol, listener: (...args: any[]) => void): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prependOnceListener(event: string | symbol, listener: (...args: any[]) => void): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  removeListener(event: string | symbol, listener: (...args: any[]) => void): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  off(event: string | symbol, listener: (...args: any[]) => void): this;
  removeAllListeners(event?: string | symbol): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  listeners(event: string | symbol): ((...args: any[]) => void)[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rawListeners(event: string | symbol): ((...args: any[]) => void)[];
  listenerCount(event: string | symbol): number;
  eventNames(): Array<string | symbol>;
  setMaxListeners(n: number): this;
  getMaxListeners(): number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  emit(event: string | symbol, ...args: any[]): boolean;
}

export class EventEmitter implements EventEmitterMethods {
  private events: Map<string | symbol, ListenerEntry[]> = new Map();
  private maxListeners = 10;

  private getEntries(event: string | symbol): ListenerEntry[] {
    let entries = this.events.get(event);
    if (!entries) {
      entries = [];
      this.events.set(event, entries);
    }
    return entries;
  }

  // `on` is the primitive: it must not dispatch back to addListener(),
  // because subclasses override addListener() as `return this.on(...)`,
  // which would recurse forever.
  addListener(event: string | symbol, listener: ListenerFn): this {
    return this.on(event, listener);
  }

  on(event: string | symbol, listener: ListenerFn): this {
    this.getEntries(event).push({ fn: listener, once: false });
    return this;
  }

  once(event: string | symbol, listener: ListenerFn): this {
    this.getEntries(event).push({ fn: listener, once: true });
    return this;
  }

  prependListener(event: string | symbol, listener: ListenerFn): this {
    this.getEntries(event).unshift({ fn: listener, once: false });
    return this;
  }

  prependOnceListener(event: string | symbol, listener: ListenerFn): this {
    this.getEntries(event).unshift({ fn: listener, once: true });
    return this;
  }

  removeListener(event: string | symbol, listener: ListenerFn): this {
    const entries = this.events.get(event);
    if (entries) {
      for (let i = entries.length - 1; i >= 0; i--) {
        if (entries[i].fn === listener) {
          entries.splice(i, 1);
          break;
        }
      }
      if (entries.length === 0) {
        this.events.delete(event);
      }
    }
    return this;
  }

  off(event: string | symbol, listener: ListenerFn): this {
    return this.removeListener(event, listener);
  }

  removeAllListeners(event?: string | symbol): this {
    if (event !== undefined) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
    return this;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  emit(event: string | symbol, ...args: any[]): boolean {
    const entries = this.events.get(event);
    if (!entries || entries.length === 0) {
      // Node.js throws an uncaught exception for an unhandled 'error' event.
      // On OpenHarmony that would crash the application, so it is logged
      // through the gRPC logger instead.
      if (event === 'error' && args.length > 0) {
        log(LogVerbosity.ERROR, 'Unhandled "error" event:', getErrorMessage(args[0]));
      }
      return false;
    }
    // Copy so that listeners added/removed during emission don't affect this
    // dispatch, matching Node.js semantics.
    const snapshot = entries.slice();
    for (const entry of snapshot) {
      if (entry.once) {
        this.removeListener(event, entry.fn);
      }
      entry.fn.apply(this, args);
    }
    return true;
  }

  listeners(event: string | symbol): ListenerFn[] {
    return (this.events.get(event) ?? []).map(entry => entry.fn);
  }

  rawListeners(event: string | symbol): ListenerFn[] {
    return this.listeners(event);
  }

  listenerCount(event: string | symbol): number {
    return this.events.get(event)?.length ?? 0;
  }

  eventNames(): (string | symbol)[] {
    return Array.from(this.events.keys());
  }

  setMaxListeners(n: number): this {
    this.maxListeners = n;
    return this;
  }

  getMaxListeners(): number {
    return this.maxListeners;
  }
}