interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

export function getCachedValue<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string
): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

export function setCachedValue<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number
): void {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export async function getOrSetCachedAsync<T>(
  cache: Map<string, CacheEntry<T>>,
  inFlight: Map<string, Promise<T>>,
  key: string,
  ttlMs: number,
  producer: () => Promise<T>
): Promise<T> {
  const cached = getCachedValue(cache, key);
  if (cached !== null) return cached;

  const pending = inFlight.get(key);
  if (pending) return pending;

  const promise = producer()
    .then((value) => {
      setCachedValue(cache, key, value, ttlMs);
      return value;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}
