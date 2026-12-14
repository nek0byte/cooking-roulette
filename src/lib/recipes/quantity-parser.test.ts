import { describe, it, expect } from "vitest";
import { scaleQuantity, scaleCalories } from "./quantity-parser";

describe("quantity-parser", () => {
  describe("scaleQuantity", () => {
    it("returns empty string for null or undefined", () => {
      expect(scaleQuantity(null, 2)).toBe("");
      expect(scaleQuantity(undefined, 2)).toBe("");
    });

    it("returns original string when ratio is 1", () => {
      expect(scaleQuantity("2 cups", 1)).toBe("2 cups");
    });

    it("scales integer quantities accurately", () => {
      expect(scaleQuantity("2 cups", 0.5)).toBe("1 cups");
      expect(scaleQuantity("4 (6 oz) fillets", 2)).toBe("8 (6 oz) fillets");
      expect(scaleQuantity("400g", 1.5)).toBe("600g");
    });

    it("scales fractions and mixed numbers", () => {
      expect(scaleQuantity("1/2 cup", 2)).toBe("1 cup");
      expect(scaleQuantity("1/4 tsp", 2)).toBe("1/2 tsp");
      expect(scaleQuantity("1 1/2 tbsp", 2)).toBe("3 tbsp");
      expect(scaleQuantity("1 cup", 0.5)).toBe("1/2 cup");
      expect(scaleQuantity("1 cup", 1.5)).toBe("1 1/2 cup");
    });

    it("scales decimals cleanly", () => {
      expect(scaleQuantity("2.5 tbsp", 2)).toBe("5 tbsp");
      expect(scaleQuantity("1.25 cups", 2)).toBe("2 1/2 cups");
    });

    it("leaves non-numeric descriptions unchanged", () => {
      expect(scaleQuantity("salt to taste", 3)).toBe("salt to taste");
      expect(scaleQuantity("a pinch", 2)).toBe("a pinch");
    });
  });

  describe("scaleCalories", () => {
    it("returns null when calories is null", () => {
      expect(scaleCalories(null, 2)).toBeNull();
    });

    it("scales calories proportionally and rounds", () => {
      expect(scaleCalories(520, 1.5)).toBe(780);
      expect(scaleCalories(400, 0.5)).toBe(200);
    });
  });
});
