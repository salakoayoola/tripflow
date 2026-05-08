interface FetchJsonOptions {
  attempts?: number;
  timeoutMs?: number;
  retryBaseDelayMs?: number;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status < 600);
}

export async function fetchJsonWithRetry<T>(
  input: string,
  init?: RequestInit,
  options?: FetchJsonOptions
): Promise<T> {
  const attempts = options?.attempts ?? 3;
  const timeoutMs = options?.timeoutMs ?? 8000;
  const retryBaseDelayMs = options?.retryBaseDelayMs ?? 250;
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(input, {
        ...init,
        signal: controller.signal,
        cache: "no-store",
      });

      if (!response.ok) {
        if (isRetryableStatus(response.status) && attempt < attempts) {
          await delay(retryBaseDelayMs * attempt);
          continue;
        }
        throw new Error(`Request failed: ${response.status}`);
      }

      return (await response.json()) as T;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await delay(retryBaseDelayMs * attempt);
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
}
