const DEFAULT_LIMIT = 10;
const DEFAULT_WINDOW_MS = 60_000;
const REDIS_TIMEOUT_MS = 1500;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const inMemoryHits = new Map<string, number[]>();
const sessionCache = new Map<string, { value: unknown; expiresAt: number }>();

export function resetInMemoryRateLimits(): void {
  inMemoryHits.clear();
  sessionCache.clear();
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

function authHeaders(token: string, json = false): Record<string, string> {
  return json
    ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
    : { Authorization: `Bearer ${token}` };
}

export async function checkSpinRateLimit(
  userId: string,
  opts: { limit?: number; windowMs?: number; fetchFn?: typeof fetch } = {}
): Promise<RateLimitResult> {
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const windowMs = opts.windowMs ?? DEFAULT_WINDOW_MS;
  const config = getRedisConfig();

  if (!config) {
    const now = Date.now();
    const cutoff = now - windowMs;
    const hits = (inMemoryHits.get(userId) ?? []).filter((t) => t > cutoff);

    if (hits.length >= limit) {
      inMemoryHits.set(userId, hits);
      return {
        allowed: false,
        remaining: 0,
        resetAt: hits[0] + windowMs,
      };
    }

    hits.push(now);
    inMemoryHits.set(userId, hits);
    return {
      allowed: true,
      remaining: Math.max(0, limit - hits.length),
      resetAt: now + windowMs,
    };
  }

  const fetchFn = opts.fetchFn ?? fetch;
  const windowBucket = Math.floor(Date.now() / windowMs);
  const key = `ratelimit:spin:${userId}:${windowBucket}`;

  try {
    const res = await fetchFn(`${config.url}/pipeline`, {
      method: "POST",
      headers: authHeaders(config.token, true),
      body: JSON.stringify([
        { command: "INCR", args: [key] },
        { command: "PEXPIRE", args: [key, String(windowMs)] },
      ]),
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Upstash HTTP ${res.status}`);
    }

    const data = (await res.json()) as Array<{
      result?: number;
      error?: string;
    }>;
    const count = Number(data?.[0]?.result ?? 0);
    const resetAt = (windowBucket + 1) * windowMs;

    if (count > limit) {
      return { allowed: false, remaining: 0, resetAt };
    }
    return { allowed: true, remaining: Math.max(0, limit - count), resetAt };
  } catch (error) {
    console.warn(
      `[rate-limit] Redis unavailable, failing open for user ${userId}:`,
      error
    );
    return {
      allowed: true,
      remaining: 1,
      resetAt: Date.now() + windowMs,
    };
  }
}

export async function getCachedSessionUser<T>(
  tokenHash: string,
  fetcher: () => Promise<T>,
  ttlSeconds = 60,
  fetchFn: typeof fetch = fetch
): Promise<T> {
  const config = getRedisConfig();
  const key = `session:${tokenHash}`;

  if (!config) {
    const cached = sessionCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }
    const value = await fetcher();
    sessionCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
    return value;
  }

  let cachedRaw: string | null = null;
  try {
    const getRes = await fetchFn(`${config.url}/get/${encodeURIComponent(key)}`, {
      headers: authHeaders(config.token),
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
    if (!getRes.ok) {
      throw new Error(`Upstash GET HTTP ${getRes.status}`);
    }
    const getData = (await getRes.json()) as { result?: string | null };
    cachedRaw = getData?.result ?? null;
  } catch (error) {
    console.warn("[session-cache] Redis GET failed, falling back:", error);
  }

  if (cachedRaw) {
    try {
      return JSON.parse(cachedRaw) as T;
    } catch {
      console.warn("[session-cache] Corrupt cache entry, refetching");
    }
  }

  const value = await fetcher();

  try {
    const setRes = await fetchFn(
      `${config.url}/setex/${encodeURIComponent(key)}/${ttlSeconds}`,
      {
        method: "POST",
        headers: authHeaders(config.token),
        body: JSON.stringify(value),
        signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
      }
    );
    if (!setRes.ok) {
      throw new Error(`Upstash SETEX HTTP ${setRes.status}`);
    }
  } catch (error) {
    console.warn("[session-cache] Redis SETEX failed, ignoring:", error);
  }

  return value;
}
