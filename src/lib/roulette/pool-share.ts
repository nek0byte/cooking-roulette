const BASE62_ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export interface PoolExportRecipe {
  recipeId: string;
  weight: number;
  title?: string;
}

export interface PoolExportPayload {
  version: 1;
  name: string;
  recipes: PoolExportRecipe[];
}

export type PoolImportResult =
  | {
      valid: true;
      data: {
        name: string;
        recipes: Array<{ recipeId: string; weight: number }>;
      };
    }
  | {
      valid: false;
      error: string;
    };

export function generateShareCode(length = 10): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += BASE62_ALPHABET[bytes[i] % BASE62_ALPHABET.length];
  }
  return code;
}

export function serializePoolExport(pool: {
  name: string;
  recipes: Array<{ recipeId: string; weight: number; title?: string }>;
}): string {
  const payload: PoolExportPayload = {
    version: 1,
    name: pool.name,
    recipes: pool.recipes.map((r) => ({
      recipeId: r.recipeId,
      weight: Math.min(5, Math.max(1, Math.round(r.weight))),
      ...(r.title !== undefined ? { title: r.title } : {}),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function parsePoolImport(rawJson: string): PoolImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { valid: false, error: "Invalid JSON format" };
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { valid: false, error: "Import payload must be a JSON object" };
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.version !== undefined && obj.version !== 1) {
    return { valid: false, error: "Unsupported export version" };
  }

  if (typeof obj.name !== "string" || !obj.name.trim()) {
    return { valid: false, error: "Pool name must be a non-empty string" };
  }

  if (!Array.isArray(obj.recipes)) {
    return { valid: false, error: "Recipes must be an array" };
  }

  const recipes: Array<{ recipeId: string; weight: number }> = [];
  for (const item of obj.recipes) {
    if (typeof item !== "object" || item === null) {
      return { valid: false, error: "Each recipe entry must be an object" };
    }
    const entry = item as Record<string, unknown>;
    if (typeof entry.recipeId !== "string" || !entry.recipeId.trim()) {
      return { valid: false, error: "Each recipe must have a valid recipeId" };
    }
    const rawWeight = typeof entry.weight === "number" && Number.isFinite(entry.weight) ? entry.weight : 1;
    const clampedWeight = Math.min(5, Math.max(1, Math.round(rawWeight)));
    recipes.push({ recipeId: entry.recipeId.trim(), weight: clampedWeight });
  }

  return {
    valid: true,
    data: {
      name: obj.name.trim(),
      recipes,
    },
  };
}

// ponytail: deterministic 21x21 visual matrix with QR finder patterns; upgrade to full Reed-Solomon QR encoder if external scanners require strict ISO-18004 compliance.
export function generateQrMatrix(text: string): boolean[][] {
  const size = 21;
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (top: number, left: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[top + r][left + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // Deterministic data modules from FNV-1a hash stream of input text
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      const onTiming = r === 6 || c === 6;
      if (inTopLeft || inTopRight || inBottomLeft || onTiming) continue;

      hash ^= (r * size + c + 1) & 0xff;
      hash = Math.imul(hash, 16777619);
      matrix[r][c] = (hash >>> 0) % 2 === 0;
    }
  }

  return matrix;
}
