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

import buffer from '@ohos.buffer';
import { Buffer } from './wrapper/buffer';

/**
 * ORCA (Open Request Cost Aggregation) load report, the message
 * `xds.data.orca.v3.OrcaLoadReport`:
 *
 *   double cpu_utilization = 1;
 *   double mem_utilization = 2;
 *   uint64 rps = 3 [deprecated = true];
 *   map<string, double> request_cost = 4;
 *   map<string, double> utilization = 5;
 *   double rps_fractional = 6;
 *   double eps = 7;
 *   map<string, double> named_metrics = 8;
 *   double application_utilization = 9;
 *
 * The report is encoded with a small hand-written protobuf writer, so no
 * generated message code is needed for it.
 */
interface OrcaLoadReport {
  cpu_utilization?: number;
  mem_utilization?: number;
  application_utilization?: number;
  request_cost?: { [name: string]: number };
  utilization?: { [name: string]: number };
  rps_fractional?: number;
  eps?: number;
  named_metrics?: { [name: string]: number };
}

/** Minimal protobuf wire-format writer. */
class ProtoWriter {
  private chunks: Uint8Array[] = [];

  varint(value: number): void {
    let v = value >>> 0;
    while (v > 0x7f) {
      this.chunks.push(Uint8Array.from([v & 0x7f | 0x80]));
      v = v >>> 7;
    }
    this.chunks.push(Uint8Array.from([v]));
  }

  tag(fieldNumber: number, wireType: number): void {
    this.varint((fieldNumber << 3) | wireType);
  }

  /** A `double` field (wire type 1). */
  double(fieldNumber: number, value: number): void {
    this.tag(fieldNumber, 1);
    const bytes = new Uint8Array(8);
    const view = new DataView(bytes.buffer);
    view.setFloat64(0, value, true);
    this.chunks.push(bytes);
  }

  /** A length-delimited field (wire type 2). */
  bytes(fieldNumber: number, value: Uint8Array): void {
    this.tag(fieldNumber, 2);
    this.varint(value.length);
    this.chunks.push(value);
  }

  /** A `map<string, double>` field: repeated entries { string key = 1; double value = 2 }. */
  stringDoubleMap(fieldNumber: number, values: { [name: string]: number }): void {
    const names = Object.keys(values);
    for (const name of names) {
      const entry = new ProtoWriter();
      const keyBytes = new Uint8Array(name.length);
      for (let i = 0; i < name.length; i++) {
        keyBytes[i] = name.charCodeAt(i) & 0xff;
      }
      entry.bytes(1, keyBytes);
      entry.double(2, values[name]);
      this.bytes(fieldNumber, entry.finish());
    }
  }

  finish(): Uint8Array {
    let length = 0;
    for (const chunk of this.chunks) {
      length += chunk.length;
    }
    const result = new Uint8Array(length);
    let offset = 0;
    for (const chunk of this.chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    return result;
  }
}

/**
 * ORCA metrics recorder for a single request
 */
export class PerRequestMetricRecorder {
  private message: OrcaLoadReport = {};

  /**
   * Records a request cost metric measurement for the call.
   * @param name
   * @param value
   */
  recordRequestCostMetric(name: string, value: number) {
    if (!this.message.request_cost) {
      this.message.request_cost = {};
    }
    this.message.request_cost[name] = value;
  }

  /**
   * Records a request cost metric measurement for the call.
   * @param name
   * @param value
   */
  recordUtilizationMetric(name: string, value: number) {
    if (!this.message.utilization) {
      this.message.utilization = {};
    }
    this.message.utilization[name] = value;
  }

  /**
   * Records an opaque named metric measurement for the call.
   * @param name
   * @param value
   */
  recordNamedMetric(name: string, value: number) {
    if (!this.message.named_metrics) {
      this.message.named_metrics = {};
    }
    this.message.named_metrics[name] = value;
  }

  /**
   * Records the CPU utilization metric measurement for the call.
   * @param value
   */
  recordCPUUtilizationMetric(value: number) {
    this.message.cpu_utilization = value;
  }

  /**
   * Records the memory utilization metric measurement for the call.
   * @param value
   */
  recordMemoryUtilizationMetric(value: number) {
    this.message.mem_utilization = value;
  }

  /**
   * Records the memory utilization metric measurement for the call.
   * @param value
   */
  recordApplicationUtilizationMetric(value: number) {
    this.message.application_utilization = value;
  }

  /**
   * Records the queries per second measurement.
   * @param value
   */
  recordQpsMetric(value: number) {
    this.message.rps_fractional = value;
  }

  /**
   * Records the errors per second measurement.
   * @param value
   */
  recordEpsMetric(value: number) {
    this.message.eps = value;
  }

  serialize(): Buffer {
    const w = new ProtoWriter();
    const m = this.message;
    if (m.cpu_utilization !== undefined) {
      w.double(1, m.cpu_utilization);
    }
    if (m.mem_utilization !== undefined) {
      w.double(2, m.mem_utilization);
    }
    if (m.application_utilization !== undefined) {
      w.double(9, m.application_utilization);
    }
    if (m.request_cost) {
      w.stringDoubleMap(4, m.request_cost);
    }
    if (m.utilization) {
      w.stringDoubleMap(5, m.utilization);
    }
    if (m.rps_fractional !== undefined) {
      w.double(6, m.rps_fractional);
    }
    if (m.eps !== undefined) {
      w.double(7, m.eps);
    }
    if (m.named_metrics) {
      w.stringDoubleMap(8, m.named_metrics);
    }
    return buffer.from(w.finish());
  }
}
