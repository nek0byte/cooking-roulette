import { describe, it, expect } from "vitest";
import {
  recipeFormSchema,
  validateImageFile,
  MAX_IMAGE_SIZE_BYTES,
} from "./recipe";

const validPayload = {
  title: "Garlic Butter Shrimp",
  description:
    "Quick pan-seared shrimp tossed in a savory garlic butter and lemon sauce.",
  cuisine: "Italian",
  difficulty: "easy" as const,
  prepTimeMin: 10,
  cookTimeMin: 12,
  servings: 4,
  calories: 380,
  imageUrl: "https://example.com/shrimp.jpg",
  tags: ["seafood", "quick"],
  status: "published" as const,
  ingredients: [
    { name: "Shrimp", quantity: "1 lb", optional: false },
    { name: "Parsley", quantity: "2 tbsp", optional: true },
  ],
  instructions: [
    "Pat shrimp dry and season with salt and pepper.",
    "Sear in butter with garlic for 3 minutes until pink.",
  ],
};

describe("recipeFormSchema", () => {
  it("accepts a valid recipe payload", () => {
    const result = recipeFormSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Garlic Butter Shrimp");
      expect(result.data.imageUrl).toBe("https://example.com/shrimp.jpg");
    }
  });

  it("normalizes empty imageUrl string to null and defaults status/tags", () => {
    const rest = {
      title: validPayload.title,
      description: validPayload.description,
      cuisine: validPayload.cuisine,
      difficulty: validPayload.difficulty,
      prepTimeMin: validPayload.prepTimeMin,
      cookTimeMin: validPayload.cookTimeMin,
      servings: validPayload.servings,
      ingredients: validPayload.ingredients,
      instructions: validPayload.instructions,
    };
    const result = recipeFormSchema.safeParse({
      ...rest,
      imageUrl: "",
      calories: null,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.imageUrl).toBeNull();
      expect(result.data.status).toBe("draft");
      expect(result.data.tags).toEqual([]);
    }
  });

  it("rejects titles shorter than 3 characters", () => {
    const result = recipeFormSchema.safeParse({
      ...validPayload,
      title: "Hi",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative prep time", () => {
    const result = recipeFormSchema.safeParse({
      ...validPayload,
      prepTimeMin: -5,
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty ingredients array", () => {
    const result = recipeFormSchema.safeParse({
      ...validPayload,
      ingredients: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty instructions array", () => {
    const result = recipeFormSchema.safeParse({
      ...validPayload,
      instructions: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects non-http(s) image URLs", () => {
    const result = recipeFormSchema.safeParse({
      ...validPayload,
      imageUrl: "ftp://example.com/shrimp.jpg",
    });
    expect(result.success).toBe(false);
  });
});

describe("validateImageFile", () => {
  it("accepts JPEG, PNG, and WebP files within 5MB", () => {
    expect(validateImageFile({ type: "image/jpeg", size: 1024 })).toEqual({
      valid: true,
    });
    expect(validateImageFile({ type: "image/png", size: 2048 })).toEqual({
      valid: true,
    });
    expect(
      validateImageFile({ type: "image/webp", size: MAX_IMAGE_SIZE_BYTES })
    ).toEqual({ valid: true });
  });

  it("rejects unsupported MIME types", () => {
    const gif = validateImageFile({ type: "image/gif", size: 1024 });
    expect(gif.valid).toBe(false);

    const svg = validateImageFile({ type: "image/svg+xml", size: 1024 });
    expect(svg.valid).toBe(false);
  });

  it("rejects files larger than 5MB", () => {
    const tooBig = validateImageFile({
      type: "image/jpeg",
      size: MAX_IMAGE_SIZE_BYTES + 1,
    });
    expect(tooBig.valid).toBe(false);
  });
});
