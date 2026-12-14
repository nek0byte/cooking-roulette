import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  checkSpinRateLimit,
  getCachedSessionUser,
  resetInMemoryRateLimits,
} from "./rate-limit";

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as Response;
}

beforeEach(() => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  resetInMemoryRateLimits();
});

afterEach(() => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  resetInMemoryRateLimits();
});

describe("checkSpinRateLimit (in-memory)", () => {
  it("allows up to 10 spins within 60s and rejects the 11th", async () => {
    for (let i = 0; i < 10; i++) {
      const result = await checkSpinRateLimit("user-1");
      expect(result.allowed).toBe(true);
    }

    const eleventh = await checkSpinRateLimit("user-1");
    expect(eleventh.allowed).toBe(false);
    expect(eleventh.remaining).toBe(0);
    expect(eleventh.resetAt).toBeGreaterThan(Date.now());
  });
});

describe("checkSpinRateLimit (Upstash REST)", () => {
  beforeEach(() => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.com";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  });

  it("allows when count <= 10", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse([
        { result: 5 },
        { result: 1 },
      ])
    ) as unknown as typeof fetch;

    const result = await checkSpinRateLimit("user-1", { fetchFn });
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(5);
  });

  it("rejects when count is 11", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse([
        { result: 11 },
        { result: 1 },
      ])
    ) as unknown as typeof fetch;

    const result = await checkSpinRateLimit("user-1", { fetchFn });
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });
});

describe("checkSpinRateLimit (fail-open)", () => {
  beforeEach(() => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.com";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  });

  it("returns allowed on network error", async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error("ECONNREFUSED");
    }) as unknown as typeof fetch;

    const result = await checkSpinRateLimit("user-1", { fetchFn });
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(1);
  });

  it("returns allowed on non-2xx HTTP status", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ error: "boom" }, false, 500)
    ) as unknown as typeof fetch;

    const result = await checkSpinRateLimit("user-1", { fetchFn });
    expect(result.allowed).toBe(true);
  });
});

describe("getCachedSessionUser", () => {
  it("caches the fetcher result for the TTL (in-memory)", async () => {
    const fetcher = vi.fn(async () => ({ id: "user-1" }));

    const first = await getCachedSessionUser("hash-1", fetcher, 60);
    const second = await getCachedSessionUser("hash-1", fetcher, 60);

    expect(first).toEqual({ id: "user-1" });
    expect(second).toEqual({ id: "user-1" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("falls back to fetcher when Redis fails", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.com";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";

    const fetcher = vi.fn(async () => ({ id: "user-2" }));
    const fetchFn = vi.fn(async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;

    const result = await getCachedSessionUser(
      "hash-2",
      fetcher,
      60,
      fetchFn
    );

    expect(result).toEqual({ id: "user-2" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
