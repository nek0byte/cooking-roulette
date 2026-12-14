import { describe, it, expect } from "vitest";
import {
  computeWheelSlices,
  calculateTargetRotation,
} from "./wheel-math";

describe("wheel-math", () => {
  describe("computeWheelSlices", () => {
    it("returns empty array for empty inputs", () => {
      expect(computeWheelSlices([])).toEqual([]);
    });

    it("calculates exact proportional sweeps for equal weights", () => {
      const items = [
        { recipeId: "r1", weight: 1, title: "Pasta" },
        { recipeId: "r2", weight: 1, title: "Salad" },
      ];
      const slices = computeWheelSlices(items);
      expect(slices).toHaveLength(2);
      expect(slices[0].startAngle).toBe(0);
      expect(slices[0].endAngle).toBe(180);
      expect(slices[0].percentage).toBe(50);
      expect(slices[1].startAngle).toBe(180);
      expect(slices[1].endAngle).toBe(360);
      expect(slices[1].percentage).toBe(50);
    });

    it("calculates proportional sweeps for weighted items", () => {
      const items = [
        { recipeId: "r1", weight: 1, title: "Soup" },
        { recipeId: "r2", weight: 3, title: "Steak" },
      ];
      const slices = computeWheelSlices(items);
      expect(slices[0].endAngle - slices[0].startAngle).toBe(90);
      expect(slices[0].percentage).toBe(25);
      expect(slices[1].endAngle - slices[1].startAngle).toBe(270);
      expect(slices[1].percentage).toBe(75);
    });
  });

  describe("calculateTargetRotation", () => {
    it("adds at least 5 full rotations (1800 deg)", () => {
      const slices = computeWheelSlices([
        { recipeId: "r1", weight: 1, title: "Soup" },
        { recipeId: "r2", weight: 1, title: "Steak" },
      ]);
      const rot = calculateTargetRotation(slices, "r1", 0);
      expect(rot).toBeGreaterThanOrEqual(1800);
    });
  });
});
