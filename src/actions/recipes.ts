"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/session";
import { ensureUserProfile } from "@/lib/auth/ensure-profile";
import {
    recipeFormSchema,
    type RecipeFormInput,
    type RecipeFormValues,
} from "@/lib/types/recipe";
import type { ActionResponse } from "@/lib/types/roulette";

interface NormalizedIngredientInput {
    name: string;
    quantity: string | null;
    optional: boolean;
}

function normalizeIngredients(
    ingredients: RecipeFormValues["ingredients"]
): NormalizedIngredientInput[] {
    const byName = new Map<string, NormalizedIngredientInput>();

    for (const item of ingredients) {
        const normalizedName = item.name.trim().toLowerCase();
        if (!normalizedName || byName.has(normalizedName)) continue;

        const quantity = item.quantity?.trim() ? item.quantity.trim() : null;
        byName.set(normalizedName, {
            name: normalizedName,
            quantity,
            optional: item.optional,
        });
    }

    return Array.from(byName.values());
}

export async function createRecipe(
    input: RecipeFormInput
): Promise<ActionResponse<{ recipeId: string }>> {
    try {
        const user = await getAuthUser();
        if (!user) {
            return { success: false, error: "Unauthorized" };
        }

        const parsed = recipeFormSchema.safeParse(input);
        if (!parsed.success) {
            return {
                success: false,
                error: parsed.error.issues[0]?.message ?? "Invalid recipe input",
            };
        }

        const data = parsed.data;
        const normalizedIngredients = normalizeIngredients(data.ingredients);
        if (normalizedIngredients.length === 0) {
            return {
                success: false,
                error: "At least one valid ingredient is required",
            };
        }

        await ensureUserProfile(user.id, user.email ?? `${user.id}@local`);

        const recipe = await prisma.$transaction(async (tx) => {
            const resolvedIngredients: {
                ingredientId: string;
                quantity: string | null;
                optional: boolean;
            }[] = [];

            for (const item of normalizedIngredients) {
                const ingredient = await tx.ingredient.upsert({
                    where: { name: item.name },
                    update: {},
                    create: { name: item.name },
                });
                resolvedIngredients.push({
                    ingredientId: ingredient.id,
                    quantity: item.quantity,
                    optional: item.optional,
                });
            }

            return tx.recipe.create({
                data: {
                    title: data.title,
                    description: data.description,
                    cuisine: data.cuisine,
                    difficulty: data.difficulty,
                    prepTimeMin: data.prepTimeMin,
                    cookTimeMin: data.cookTimeMin,
                    servings: data.servings,
                    calories: data.calories ?? null,
                    imageUrl: data.imageUrl ?? null,
                    tags: Array.from(new Set(data.tags)),
                    status: data.status,
                    instructions: data.instructions,
                    authorId: user.id,
                    ingredients: {
                        create: resolvedIngredients,
                    },
                },
                select: { id: true },
            });
        });

        revalidatePath("/recipes");
        revalidatePath("/roulette");

        return { success: true, data: { recipeId: recipe.id } };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : "Failed to create recipe",
        };
    }
}

export async function updateRecipe(
    recipeId: string,
    input: RecipeFormInput
): Promise<ActionResponse<{ recipeId: string }>> {
    try {
        const user = await getAuthUser();
        if (!user) {
            return { success: false, error: "Unauthorized" };
        }

        if (!recipeId) {
            return { success: false, error: "Recipe ID is required" };
        }

        const existing = await prisma.recipe.findUnique({
            where: { id: recipeId },
            select: { id: true, authorId: true },
        });

        if (!existing) {
            return { success: false, error: "Recipe not found" };
        }

        if (existing.authorId !== user.id) {
            return {
                success: false,
                error: "Forbidden: only the author can edit this recipe",
            };
        }

        const parsed = recipeFormSchema.safeParse(input);
        if (!parsed.success) {
            return {
                success: false,
                error: parsed.error.issues[0]?.message ?? "Invalid recipe input",
            };
        }

        const data = parsed.data;
        const normalizedIngredients = normalizeIngredients(data.ingredients);
        if (normalizedIngredients.length === 0) {
            return {
                success: false,
                error: "At least one valid ingredient is required",
            };
        }

        await prisma.$transaction(async (tx) => {
            const resolvedIngredients: {
                ingredientId: string;
                quantity: string | null;
                optional: boolean;
            }[] = [];

            for (const item of normalizedIngredients) {
                const ingredient = await tx.ingredient.upsert({
                    where: { name: item.name },
                    update: {},
                    create: { name: item.name },
                });
                resolvedIngredients.push({
                    ingredientId: ingredient.id,
                    quantity: item.quantity,
                    optional: item.optional,
                });
            }

            await tx.recipeIngredient.deleteMany({
                where: { recipeId },
            });

            await tx.recipe.update({
                where: { id: recipeId },
                data: {
                    title: data.title,
                    description: data.description,
                    cuisine: data.cuisine,
                    difficulty: data.difficulty,
                    prepTimeMin: data.prepTimeMin,
                    cookTimeMin: data.cookTimeMin,
                    servings: data.servings,
                    calories: data.calories ?? null,
                    imageUrl: data.imageUrl ?? null,
                    tags: Array.from(new Set(data.tags)),
                    status: data.status,
                    instructions: data.instructions,
                    ingredients: {
                        create: resolvedIngredients,
                    },
                },
            });
        });

        revalidatePath("/recipes");
        revalidatePath(`/recipes/${recipeId}`);
        revalidatePath(`/recipes/${recipeId}/edit`);
        revalidatePath("/roulette");

        return { success: true, data: { recipeId } };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : "Failed to update recipe",
        };
    }
}

export async function deleteRecipe(
    recipeId: string
): Promise<ActionResponse<void>> {
    try {
        const user = await getAuthUser();
        if (!user) {
            return { success: false, error: "Unauthorized" };
        }

        if (!recipeId) {
            return { success: false, error: "Recipe ID is required" };
        }

        const existing = await prisma.recipe.findUnique({
            where: { id: recipeId },
            select: { id: true, authorId: true },
        });

        if (!existing) {
            return { success: false, error: "Recipe not found" };
        }

        if (existing.authorId !== user.id) {
            return {
                success: false,
                error: "Forbidden: only the author can delete this recipe",
            };
        }

        await prisma.recipe.delete({
            where: { id: recipeId },
        });

        revalidatePath("/recipes");
        revalidatePath(`/recipes/${recipeId}`);
        revalidatePath("/roulette");

        return { success: true, data: undefined };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : "Failed to delete recipe",
        };
    }
}

export async function publishRecipe(
    recipeId: string,
    status: "draft" | "published"
): Promise<ActionResponse<{ status: "draft" | "published" }>> {
    try {
        const user = await getAuthUser();
        if (!user) {
            return { success: false, error: "Unauthorized" };
        }

        if (!recipeId) {
            return { success: false, error: "Recipe ID is required" };
        }

        if (status !== "draft" && status !== "published") {
            return { success: false, error: "Invalid recipe status" };
        }

        const existing = await prisma.recipe.findUnique({
            where: { id: recipeId },
            select: { id: true, authorId: true },
        });

        if (!existing) {
            return { success: false, error: "Recipe not found" };
        }

        if (existing.authorId !== user.id) {
            return {
                success: false,
                error: "Forbidden: only the author can publish or unpublish this recipe",
            };
        }

        await prisma.recipe.update({
            where: { id: recipeId },
            data: { status },
        });

        revalidatePath("/recipes");
        revalidatePath(`/recipes/${recipeId}`);
        revalidatePath(`/recipes/${recipeId}/edit`);
        revalidatePath("/roulette");

        return { success: true, data: { status } };
    } catch (error) {
        return {
            success: false,
            error:
                error instanceof Error
                    ? error.message
                    : "Failed to update recipe status",
        };
    }
}
