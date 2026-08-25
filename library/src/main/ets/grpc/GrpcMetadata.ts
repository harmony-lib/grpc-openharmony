/**
 * GrpcMetadata – gRPC 调用附加的有序键值对集合
 *
 * 键名始终为小写 ASCII（遵循 gRPC 规范）。
 * 二进制元数据的键名必须以 "-bin" 结尾。
 *
 * 支持同一键对应多个值（通过 add 方法），set 方法会替换已有值。
 */
export class GrpcMetadata {
  private entries: Map<string, string[]> = new Map();

  /**
   * Add a key-value pair (allows multiple values per key)
   */
  add(key: string, value: string): GrpcMetadata {
    const lowerKey = key.toLowerCase();
    const existing = this.entries.get(lowerKey) || [];
    existing.push(value);
    this.entries.set(lowerKey, existing);
    return this;
  }

  /**
   * Set a key to a single value (replaces all existing values)
   */
  set(key: string, value: string): GrpcMetadata {
    this.entries.set(key.toLowerCase(), [value]);
    return this;
  }

  /**
   * Get the first value for a key
   */
  get(key: string): string | undefined {
    const values = this.entries.get(key.toLowerCase());
    return values && values.length > 0 ? values[0] : undefined;
  }

  /**
   * Get all values for a key
   */
  getAll(key: string): string[] {
    return this.entries.get(key.toLowerCase()) || [];
  }

  /**
   * Check if a key exists
   */
  has(key: string): boolean {
    return this.entries.has(key.toLowerCase()) && (this.entries.get(key.toLowerCase())?.length ?? 0) > 0;
  }

  /**
   * Remove all values for a key
   */
  remove(key: string): GrpcMetadata {
    this.entries.delete(key.toLowerCase());
    return this;
  }

  /**
   * Get the number of unique keys
   */
  get size(): number {
    return this.entries.size;
  }

  /**
   * Check if empty
   */
  get empty(): boolean {
    return this.entries.size === 0;
  }

  /**
   * Iterate over all key-value pairs
   */
  *[Symbol.iterator](): IterableIterator<[string, string]> {
    for (const [key, values] of this.entries) {
      for (const value of values) {
        yield [key, value];
      }
    }
  }

  /**
   * Convert to a plain object (first value per key)
   */
  toObject(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, values] of this.entries) {
      if (values.length > 0) {
        result[key] = values[0];
      }
    }
    return result;
  }

  /**
   * Create from a plain object
   */
  static fromObject(obj: Record<string, string>): GrpcMetadata {
    const md = new GrpcMetadata();
    for (const key of Object.keys(obj)) {
      md.set(key, obj[key]);
    }
    return md;
  }
}
