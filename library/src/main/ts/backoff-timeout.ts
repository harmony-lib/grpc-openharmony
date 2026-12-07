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

const INITIAL_BACKOFF_MS = 1000;
const BACKOFF_MULTIPLIER = 1.6;
const MAX_BACKOFF_MS = 120000;
const BACKOFF_JITTER = 0.2;

/**
 * Get a number uniformly at random in the range [min, max)
 * @param min
 * @param max
 */
function uniformRandom(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

export interface BackoffOptions {
  initialDelay?: number;
  multiplier?: number;
  jitter?: number;
  maxDelay?: number;
}

/**
 * A timer that fires a callback after an exponentially increasing delay,
 * with jitter. Self-contained (no dependency on the removed ets/http2
 * logging layer).
 */
export class BackoffTimeout {
  private readonly initialDelay: number = INITIAL_BACKOFF_MS;
  private readonly multiplier: number = BACKOFF_MULTIPLIER;
  private readonly maxDelay: number = MAX_BACKOFF_MS;
  private readonly jitter: number = BACKOFF_JITTER;
  private nextDelay: number;
  private timeoutID: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private startTime: Date = new Date();
  private endTime: Date = new Date();

  constructor(private callback: () => void, options?: BackoffOptions) {
    if (options) {
      if (options.initialDelay) {
        this.initialDelay = options.initialDelay;
      }
      if (options.multiplier) {
        this.multiplier = options.multiplier;
      }
      if (options.jitter) {
        this.jitter = options.jitter;
      }
      if (options.maxDelay) {
        this.maxDelay = options.maxDelay;
      }
    }
    this.nextDelay = this.initialDelay;
  }

  private runTimer(delay: number) {
    this.startTime = new Date();
    this.endTime = new Date(this.startTime.getTime() + delay);
    this.timeoutID = setTimeout(() => {
      this.running = false;
      this.callback();
    }, delay);
  }

  /**
   * Call the callback after the current amount of delay time.
   */
  runOnce() {
    if (this.running) {
      return;
    }
    this.running = true;
    const delay = uniformRandom(
      this.nextDelay * (1 - this.jitter),
      this.nextDelay * (1 + this.jitter)
    );
    this.nextDelay = Math.min(this.nextDelay * this.multiplier, this.maxDelay);
    this.runTimer(delay);
  }

  /**
   * Stop the timer. The callback will not be called until `runOnce` is called
   * again.
   */
  stop() {
    if (this.timeoutID !== null) {
      clearTimeout(this.timeoutID);
      this.timeoutID = null;
    }
    this.running = false;
  }

  /**
   * Reset the delay time to its initial value. If the timer is still running,
   * retroactively apply that reset to the current timer.
   */
  reset() {
    this.nextDelay = this.initialDelay;
    if (this.running) {
      const now = new Date().getTime();
      const newEndTime = this.startTime.getTime() + this.nextDelay;
      if (newEndTime > now) {
        if (this.timeoutID !== null) {
          clearTimeout(this.timeoutID);
        }
        this.runTimer(newEndTime - now);
      }
    }
  }

  /**
   * Check whether the timer is currently running.
   */
  isRunning() {
    return this.running;
  }

  /**
   * No-op on OpenHarmony (there is no Node.js event-loop ref counting).
   */
  ref() {}

  /**
   * No-op on OpenHarmony (there is no Node.js event-loop ref counting).
   */
  unref() {}

  /**
   * Get the approximate timestamp of when the timer will fire. Only valid if
   * this.isRunning() is true.
   */
  getEndTime() {
    return this.endTime;
  }
}