import { describe, it, expect } from "vitest";
import {
  generateShareCode,
  serializePoolExport,
  parsePoolImport,
  generateQrMatrix,
} from "./pool-share";

describe("generateShareCode", () => {
  it("generates a 10-char base62 string by default", () => {
    const code = generateShareCode();
    expect(code).toHaveLength(10);
    expect(code).toMatch(/^[0-9A-Za-z]{10}$/);
  });

  it("respects custom length", () => {
    const code = generateShareCode(16);
    expect(code).toHaveLength(16);
    expect(code).toMatch(/^[0-9A-Za-z]{16}$/);
  });

  it("produces unique codes across calls", () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateShareCode()));
    expect(codes.size).toBe(50);
  });
});

describe("serializePoolExport & parsePoolImport", () => {
  it("round-trips a valid pool export", () => {
    const json = serializePoolExport({
      name: "Weeknight Favorites",
      recipes: [
        { recipeId: "rec-1", weight: 3, title: "Pasta" },
        { recipeId: "rec-2", weight: 1, title: "Tacos" },
      ],
    });

    const parsed = parsePoolImport(json);
    expect(parsed.valid).toBe(true);
    if (parsed.valid) {
      expect(parsed.data.name).toBe("Weeknight Favorites");
      expect(parsed.data.recipes).toEqual([
        { recipeId: "rec-1", weight: 3 },
        { recipeId: "rec-2", weight: 1 },
      ]);
    }
  });

  it("rejects malformed JSON", () => {
    const parsed = parsePoolImport("{not valid json");
    expect(parsed.valid).toBe(false);
  });

  it("rejects empty pool name", () => {
    const parsed = parsePoolImport(
      JSON.stringify({ version: 1, name: "   ", recipes: [] })
    );
    expect(parsed.valid).toBe(false);
  });

  it("clamps weights to 1..5", () => {
    const parsed = parsePoolImport(
      JSON.stringify({
        version: 1,
        name: "Clamped Pool",
        recipes: [
          { recipeId: "r1", weight: 0 },
          { recipeId: "r2", weight: 99 },
          { recipeId: "r3", weight: -4 },
        ],
      })
    );
    expect(parsed.valid).toBe(true);
    if (parsed.valid) {
      expect(parsed.data.recipes).toEqual([
        { recipeId: "r1", weight: 1 },
        { recipeId: "r2", weight: 5 },
        { recipeId: "r3", weight: 1 },
      ]);
    }
  });
});

describe("generateQrMatrix", () => {
  it("returns a 21x21 deterministic boolean matrix", () => {
    const m1 = generateQrMatrix("https://example.com/roulette/share/abc123");
    const m2 = generateQrMatrix("https://example.com/roulette/share/abc123");
    expect(m1).toHaveLength(21);
    expect(m1[0]).toHaveLength(21);
    expect(m1).toEqual(m2);
  });
});
