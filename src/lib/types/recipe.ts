import { z } from "zod";

export const CUISINE_OPTIONS = [
  "Italian",
  "Mexican",
  "Asian",
  "American",
  "Mediterranean",
  "Japanese",
  "French",
  "Indian",
  "Thai",
  "Other",
] as const;

export const DIFFICULTY_OPTIONS = ["easy", "medium", "hard"] as const;
export const RECIPE_STATUS_OPTIONS = ["draft", "published"] as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export type ImageValidationResult =
  | { valid: true }
  | { valid: false; error: string };

export function validateImageFile(file: {
  type: string;
  size: number;
}): ImageValidationResult {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return {
      valid: false,
      error: "Image must be a JPEG, PNG, or WebP file.",
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: "Image file cannot be empty.",
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: "Image file size must be 5MB or smaller.",
    };
  }

  return { valid: true };
}

export const recipeIngredientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Ingredient name is required")
    .max(100, "Ingredient name must be at most 100 characters"),
  quantity: z
    .string()
    .trim()
    .max(100, "Quantity must be at most 100 characters")
    .optional(),
  optional: z.boolean(),
});

export const recipeFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title must be at most 120 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(1000, "Description must be at most 1000 characters"),
  cuisine: z
    .string()
    .trim()
    .min(2, "Cuisine must be at least 2 characters")
    .max(50, "Cuisine must be at most 50 characters"),
  difficulty: z.enum(DIFFICULTY_OPTIONS, {
    error: "Select a valid difficulty",
  }),
  prepTimeMin: z
    .number({ error: "Prep time must be a number" })
    .int("Prep time must be a whole number")
    .min(0, "Prep time cannot be negative")
    .max(1440, "Prep time cannot exceed 1440 minutes"),
  cookTimeMin: z
    .number({ error: "Cook time must be a number" })
    .int("Cook time must be a whole number")
    .min(0, "Cook time cannot be negative")
    .max(1440, "Cook time cannot exceed 1440 minutes"),
  servings: z
    .number({ error: "Servings must be a number" })
    .int("Servings must be a whole number")
    .min(1, "Servings must be at least 1")
    .max(50, "Servings cannot exceed 50"),
  calories: z
    .number({ error: "Calories must be a number" })
    .int("Calories must be a whole number")
    .min(0, "Calories cannot be negative")
    .max(10000, "Calories cannot exceed 10000")
    .nullable()
    .optional(),
  imageUrl: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .url("Image URL must be a valid URL")
        .refine(
          (val) => val.startsWith("http://") || val.startsWith("https://"),
          "Image URL must start with http:// or https://"
        ),
    ])
    .nullable()
    .optional()
    .transform((val) => {
      if (!val || val.trim() === "") return null;
      return val.trim();
    }),
  tags: z.array(z.string().trim().min(1, "Tag cannot be empty")).default([]),
  status: z.enum(RECIPE_STATUS_OPTIONS).default("draft"),
  ingredients: z
    .array(recipeIngredientSchema)
    .min(1, "At least one ingredient is required"),
  instructions: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Instruction step cannot be empty")
        .max(1000, "Instruction step must be at most 1000 characters")
    )
    .min(1, "At least one instruction step is required"),
});

export type RecipeFormInput = z.input<typeof recipeFormSchema>;
export type RecipeFormValues = z.infer<typeof recipeFormSchema>;

export interface RecipeInitialData {
  id: string;
  title: string;
  description: string;
  cuisine: string;
  difficulty: (typeof DIFFICULTY_OPTIONS)[number];
  prepTimeMin: number;
  cookTimeMin: number;
  servings: number;
  calories: number | null;
  imageUrl: string | null;
  tags: string[];
  status: (typeof RECIPE_STATUS_OPTIONS)[number];
  ingredients: {
    name: string;
    quantity?: string;
    optional: boolean;
  }[];
  instructions: string[];
}
