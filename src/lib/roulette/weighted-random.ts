import type { WeightedItem } from "@/lib/types/roulette";

/**
 * Select recipe ID using cumulative weighted random sampling.
 * Boundary conditions:
 * - Empty items array throws Error.
 * - Total weight <= 0 throws Error.
 * - Negative weight items ignored / rejected.
 *
 * ponytail: Linear scan O(N). Add binary search alias method when pool item count > 1000.
 */
export function selectRecipeByWeight(
  items: WeightedItem[],
  randomFn: () => number = Math.random
): string {
  if (!items || items.length === 0) {
    throw new Error("Cannot select from empty items list");
  }

  const validItems = items.filter((item) => item.weight > 0);
  const totalWeight = validItems.reduce((acc, item) => acc + item.weight, 0);

  if (totalWeight <= 0) {
    throw new Error("Total weight must be positive");
  }

  const randomVal = randomFn() * totalWeight;
  let cumulative = 0;

  for (const item of validItems) {
    cumulative += item.weight;
    if (randomVal < cumulative) {
      return item.recipeId;
    }
  }

  return validItems[validItems.length - 1].recipeId;
}
