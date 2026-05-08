/**
 * Client-side photo helper. Uses an internal API route so provider retries,
 * caching, and rate handling stay centralized on the server.
 */

const ACCESS_KEY = process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY;

const cache = new Map<string, string | null>();
const inFlight = new Map<string, Promise<string | null>>();

export function isUnsplashEnabled(): boolean {
  return !!ACCESS_KEY;
}

export async function getUnsplashPhoto(query: string): Promise<string | null> {
  if (!ACCESS_KEY) return null;

  const key = query.trim().toLowerCase();
  if (!key) return null;

  if (cache.has(key)) return cache.get(key)!;
  const pending = inFlight.get(key);
  if (pending) return pending;

  const promise = (async (): Promise<string | null> => {
    try {
      const params = new URLSearchParams({ query: key });
      const response = await fetch(`/api/photos/unsplash?${params.toString()}`, {
        cache: "no-store",
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { url?: string | null };
      return typeof data.url === "string" ? data.url : null;
    } catch {
      return null;
    }
  })()
    .then((url) => {
      cache.set(key, url);
      return url;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}
