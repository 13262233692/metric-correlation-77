import NodeCache from 'node-cache';
import type { CacheConfig } from '../../../shared/types';

const defaultConfig: CacheConfig = {
  stdTTL: 3600,
  checkperiod: 600,
  maxKeys: 1000,
};

class CacheService {
  private cache: NodeCache;

  constructor(config: Partial<CacheConfig> = {}) {
    const mergedConfig = { ...defaultConfig, ...config };
    this.cache = new NodeCache({
      stdTTL: mergedConfig.stdTTL,
      checkperiod: mergedConfig.checkperiod,
      maxKeys: mergedConfig.maxKeys,
    });
  }

  get<T>(key: string): T | undefined {
    return this.cache.get<T>(key);
  }

  set<T>(key: string, value: T, ttl?: number): boolean {
    if (ttl !== undefined) {
      return this.cache.set(key, value, ttl);
    }
    return this.cache.set(key, value);
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  del(key: string): number {
    return this.cache.del(key);
  }

  flushAll(): void {
    this.cache.flushAll();
  }

  getKeys(): string[] {
    return this.cache.keys();
  }

  getStats(): NodeCache.Stats {
    return this.cache.getStats();
  }
}

export const cacheService = new CacheService();
export default CacheService;
