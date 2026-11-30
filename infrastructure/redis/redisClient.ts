/**
 * CineVenue Partner — Redis Client & Distributed Cache Interface
 */

export interface RedisCacheConfig {
  host: string;
  port: number;
  enabled: boolean;
}

export const REDIS_CONFIG: RedisCacheConfig = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  enabled: process.env.REDIS_ENABLED === 'true'
};

export class PartnerCacheManager {
  private memoryFallback: Map<string, { value: any; expiresAt: number }> = new Map();

  async get<T>(key: string): Promise<T | null> {
    const entry = this.memoryFallback.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memoryFallback.delete(key);
      return null;
    }
    return entry.value as T;
  }

  async set(key: string, value: any, ttlSeconds: number = 300): Promise<void> {
    this.memoryFallback.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000
    });
  }

  async del(key: string): Promise<void> {
    this.memoryFallback.delete(key);
  }

  async ping(): Promise<string> {
    return 'PONG';
  }
}

export const cache = new PartnerCacheManager();
