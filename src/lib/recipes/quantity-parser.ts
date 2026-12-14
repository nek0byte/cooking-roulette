const FRACTION_MAP: Array<[number, string]> = [
  [0.25, "1/4"],
  [1 / 3, "1/3"],
  [0.5, "1/2"],
  [2 / 3, "2/3"],
  [0.75, "3/4"],
];

function formatScaledNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";

  const whole = Math.floor(value);
  const frac = value - whole;

  if (frac < 0.02) {
    return String(whole);
  }
  if (frac > 0.98) {
    return String(whole + 1);
  }

  for (const [target, label] of FRACTION_MAP) {
    if (Math.abs(frac - target) < 0.025) {
      return whole > 0 ? `${whole} ${label}` : label;
    }
  }

  return String(Number(value.toFixed(2)));
}

/**
 * Parses leading numeric/fraction quantity (e.g. "1/2 cup", "2.5 tbsp", "1 1/2 tsp", "400g")
 * and scales it by `ratio`. Non-numeric strings (e.g. "salt to taste") are returned unchanged.
 */
export function scaleQuantity(
  quantity: string | null | undefined,
  ratio: number
): string {
  if (!quantity) return "";
  if (!Number.isFinite(ratio) || ratio <= 0 || ratio === 1) {
    return quantity;
  }

  const trimmed = quantity.trim();

  // Match mixed fraction ("1 1/2 ..."), simple fraction ("1/2 ..."), or decimal/int ("2.5 ...", "400g")
  const match = trimmed.match(
    /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)([\s\S]*)$/
  );
  if (!match) {
    return quantity;
  }

  const numPart = match[1];
  const rest = match[2];

  let numericValue: number;
  if (numPart.includes(" ") && numPart.includes("/")) {
    const [wholeStr, fracStr] = numPart.split(/\s+/);
    const [numStr, denStr] = fracStr.split("/");
    const den = Number(denStr);
    if (!den) return quantity;
    numericValue = Number(wholeStr) + Number(numStr) / den;
  } else if (numPart.includes("/")) {
    const [numStr, denStr] = numPart.split("/");
    const den = Number(denStr);
    if (!den) return quantity;
    numericValue = Number(numStr) / den;
  } else {
    numericValue = Number(numPart);
  }

  if (!Number.isFinite(numericValue)) {
    return quantity;
  }

  const scaled = formatScaledNumber(numericValue * ratio);
  return `${scaled}${rest}`;
}

export function scaleCalories(
  calories: number | null | undefined,
  ratio: number
): number | null {
  if (calories == null) return null;
  if (!Number.isFinite(ratio) || ratio <= 0) return calories;
  return Math.round(calories * ratio);
}
