import { describe, expect, it } from "vitest";
import { selectRecipeByWeight } from "./weighted-random";

describe("selectRecipeByWeight", () => {
  it("throws error when items array is empty", () => {
    expect(() => selectRecipeByWeight([])).toThrow("Cannot select from empty items list");
  });

  it("throws error when all item weights are zero or negative", () => {
    const items = [
      { recipeId: "r1", weight: 0 },
      { recipeId: "r2", weight: 0 },
    ];
    expect(() => selectRecipeByWeight(items)).toThrow("Total weight must be positive");
  });

  it("returns single item deterministically", () => {
    const items = [{ recipeId: "r1", weight: 5 }];
    expect(selectRecipeByWeight(items)).toBe("r1");
    expect(selectRecipeByWeight(items, () => 0.1)).toBe("r1");
    expect(selectRecipeByWeight(items, () => 0.99)).toBe("r1");
  });

  it("selects exact item based on deterministic randomFn boundaries", () => {
    const items = [
      { recipeId: "r1", weight: 1 },
      { recipeId: "r2", weight: 2 },
      { recipeId: "r3", weight: 3 },
    ];
    // Total weight = 6
    // r1: [0, 1) -> randomFn in [0, 1/6)
    // r2: [1, 3) -> randomFn in [1/6, 3/6) = [0.1666, 0.5)
    // r3: [3, 6) -> randomFn in [3/6, 1) = [0.5, 1)

    expect(selectRecipeByWeight(items, () => 0.0)).toBe("r1");
    expect(selectRecipeByWeight(items, () => 0.15)).toBe("r1");
    expect(selectRecipeByWeight(items, () => 0.2)).toBe("r2");
    expect(selectRecipeByWeight(items, () => 0.49)).toBe("r2");
    expect(selectRecipeByWeight(items, () => 0.5)).toBe("r3");
    expect(selectRecipeByWeight(items, () => 0.99)).toBe("r3");
  });

  it("excludes items with zero weight", () => {
    const items = [
      { recipeId: "zero1", weight: 0 },
      { recipeId: "active1", weight: 1 },
      { recipeId: "zero2", weight: 0 },
    ];

    expect(selectRecipeByWeight(items, () => 0.0)).toBe("active1");
    expect(selectRecipeByWeight(items, () => 0.5)).toBe("active1");
    expect(selectRecipeByWeight(items, () => 0.99)).toBe("active1");
  });

  it("matches expected statistical distribution over multiple runs", () => {
    const items = [
      { recipeId: "r1", weight: 1 }, // ~16.7%
      { recipeId: "r2", weight: 2 }, // ~33.3%
      { recipeId: "r3", weight: 3 }, // ~50.0%
    ];

    const iterations = 10000;
    const counts: Record<string, number> = { r1: 0, r2: 0, r3: 0 };

    for (let i = 0; i < iterations; i++) {
      const selected = selectRecipeByWeight(items);
      counts[selected]++;
    }

    const r1Ratio = counts.r1 / iterations;
    const r2Ratio = counts.r2 / iterations;
    const r3Ratio = counts.r3 / iterations;

    // Tolerance ±0.03
    expect(r1Ratio).toBeGreaterThan(0.13);
    expect(r1Ratio).toBeLessThan(0.20);

    expect(r2Ratio).toBeGreaterThan(0.30);
    expect(r2Ratio).toBeLessThan(0.37);

    expect(r3Ratio).toBeGreaterThan(0.46);
    expect(r3Ratio).toBeLessThan(0.54);
  });
});
