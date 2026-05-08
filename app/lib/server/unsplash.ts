import { fetchJsonWithRetry } from "./http";

/**
 * Server-side Unsplash client.
 *
 * Guardrails to stay polite to the Unsplash free tier (50 req/hour):
 *   - Module-level cache with TTL (24h for hits, 1h for misses).
 *   - In-flight dedup so a thundering herd of identical queries hits the API once.
 *   - Sliding-window rate limit (40 req / rolling hour) — slightly under the
 *     50/hr quota so we never get rejected. Returns null without hitting the
 *     API when over the limit; the next caller after the window slides will retry.
 */

const ENDPOINT = "https://api.unsplash.com/search/photos";
const ACCESS_KEY =
  process.env.UNSPLASH_ACCESS_KEY || process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY;

const TTL_HIT_MS = 24 * 60 * 60 * 1000; // 24h for found photos
const TTL_MISS_MS = 60 * 60 * 1000;     // 1h for nulls — re-check obscure queries eventually
const HOURLY_LIMIT = 40;                // < Unsplash free tier (50/hr)

interface UnsplashSearchResult {
  results?: Array<{
    urls?: {
      small?: string;
    };
  }>;
}

interface CacheEntry {
  url: string | null;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<string | null>>();
const recentRequests: number[] = []; // timestamps in ms, sliding window

function isWithinRateLimit(): boolean {
  const now = Date.now();
  const cutoff = now - 60 * 60 * 1000;
  while (recentRequests.length > 0 && recentRequests[0] < cutoff) {
    recentRequests.shift();
  }
  return recentRequests.length < HOURLY_LIMIT;
}

function recordRequest(): void {
  recentRequests.push(Date.now());
}

export function isUnsplashEnabledOnServer(): boolean {
  return !!ACCESS_KEY;
}

export async function fetchUnsplashPhotoFromProvider(
  query: string
): Promise<string | null> {
  if (!ACCESS_KEY) return null;

  const key = query.trim().toLowerCase();
  if (!key) return null;

  // Cache hit (still fresh).
  const cached = cache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.url;
  }

  // Already fetching this exact query — share the promise.
  const pending = inFlight.get(key);
  if (pending) return pending;

  // Soft rate limit: drop the request silently when over budget.
  if (!isWithinRateLimit()) {
    return null;
  }

  const promise = (async (): Promise<string | null> => {
    const params = new URLSearchParams({
      query: key,
      per_page: "1",
      orientation: "landscape",
      content_filter: "high",
    });

    try {
      recordRequest();
      const data = await fetchJsonWithRetry<UnsplashSearchResult>(
        `${ENDPOINT}?${params}`,
        {
          headers: {
            Authorization: `Client-ID ${ACCESS_KEY}`,
            "Accept-Version": "v1",
          },
        },
        { attempts: 3, timeoutMs: 9000, retryBaseDelayMs: 300 }
      );
      const url = data?.results?.[0]?.urls?.small;
      return typeof url === "string" ? url : null;
    } catch {
      return null;
    }
  })()
    .then((url) => {
      cache.set(key, {
        url,
        expiresAt: Date.now() + (url ? TTL_HIT_MS : TTL_MISS_MS),
      });
      return url;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}
