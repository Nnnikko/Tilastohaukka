import NodeCache from 'node-cache'

const cache = new NodeCache({ stdTTL: 3600, checkperiod: 600 })

export function getCache<T>(key: string): T | undefined {
  return cache.get<T>(key)
}

export function setCache<T>(key: string, value: T, ttl?: number): void {
  cache.set(key, value, ttl ?? 3600)
}

export function flushCache(): void {
  cache.flushAll()
}
