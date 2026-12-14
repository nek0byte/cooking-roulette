"use server";

import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/session";
import { checkSpinRateLimit } from "@/lib/rate-limit";
import { selectRecipeByWeight } from "@/lib/roulette/weighted-random";
import { generateShareCode, parsePoolImport } from "@/lib/roulette/pool-share";
import type {
  ActionResponse,
  CreatePoolInput,
  AddRecipeToPoolInput,
  RemoveRecipeFromPoolInput,
  UpdateRecipeWeightInput,
  DeletePoolInput,
  SpinPoolInput,
  SpinResult,
  TogglePoolPublicInput,
  CloneSharedPoolInput,
  ImportPoolFromJsonInput,
} from "@/lib/types/roulette";

export async function createPool(
  input: CreatePoolInput
): Promise<ActionResponse<{ poolId: string }>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const trimmedName = input.name?.trim();
    if (!trimmedName) {
      return { success: false, error: "Pool name is required" };
    }

    const pool = await prisma.roulettePool.create({
      data: {
        name: trimmedName,
        userId: user.id,
        recipes: input.recipeIds?.length
          ? {
              create: input.recipeIds.map((recipeId) => ({
                recipeId,
                weight: 1,
              })),
            }
          : undefined,
      },
    });

    return { success: true, data: { poolId: pool.id } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create pool",
    };
  }
}

export async function addRecipeToPool(
  input: AddRecipeToPoolInput
): Promise<ActionResponse<void>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const pool = await prisma.roulettePool.findFirst({
      where: {
        id: input.poolId,
        userId: user.id,
      },
    });

    if (!pool) {
      return { success: false, error: "Pool not found or unauthorized" };
    }

    const recipe = await prisma.recipe.findFirst({
      where: {
        id: input.recipeId,
        status: "published",
      },
    });

    if (!recipe) {
      return { success: false, error: "Recipe not found or not published" };
    }

    const weight = input.weight !== undefined ? Math.max(1, input.weight) : 1;

    await prisma.roulettePoolRecipe.upsert({
      where: {
        poolId_recipeId: {
          poolId: input.poolId,
          recipeId: input.recipeId,
        },
      },
      update: {
        weight,
      },
      create: {
        poolId: input.poolId,
        recipeId: input.recipeId,
        weight,
      },
    });

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to add recipe to pool",
    };
  }
}

export async function removeRecipeFromPool(
  input: RemoveRecipeFromPoolInput
): Promise<ActionResponse<void>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const pool = await prisma.roulettePool.findFirst({
      where: {
        id: input.poolId,
        userId: user.id,
      },
    });

    if (!pool) {
      return { success: false, error: "Pool not found or unauthorized" };
    }

    await prisma.roulettePoolRecipe.deleteMany({
      where: {
        poolId: input.poolId,
        recipeId: input.recipeId,
      },
    });

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to remove recipe from pool",
    };
  }
}

export async function updateRecipeWeight(
  input: UpdateRecipeWeightInput
): Promise<ActionResponse<void>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const pool = await prisma.roulettePool.findFirst({
      where: { id: input.poolId, userId: user.id },
    });
    if (!pool) {
      return { success: false, error: "Pool not found or unauthorized" };
    }

    const clampedWeight = Math.min(5, Math.max(1, Math.floor(input.weight)));

    await prisma.roulettePoolRecipe.update({
      where: {
        poolId_recipeId: {
          poolId: input.poolId,
          recipeId: input.recipeId,
        },
      },
      data: {
        weight: clampedWeight,
      },
    });

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update recipe weight",
    };
  }
}

export async function deletePool(
  input: DeletePoolInput
): Promise<ActionResponse<void>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    await prisma.roulettePool.deleteMany({
      where: {
        id: input.poolId,
        userId: user.id,
      },
    });

    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete pool",
    };
  }
}

export async function spinPool(
  input: SpinPoolInput
): Promise<ActionResponse<SpinResult>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const rate = await checkSpinRateLimit(user.id);
    if (!rate.allowed) {
      return { success: false, error: "Too many spins. Please wait a moment." };
    }

    const pool = await prisma.roulettePool.findFirst({
      where: {
        id: input.poolId,
        userId: user.id,
      },
      include: {
        recipes: {
          where: {
            weight: {
              gt: 0,
            },
          },
        },
      },
    });

    if (!pool) {
      return { success: false, error: "Pool not found or unauthorized" };
    }

    if (!pool.recipes || pool.recipes.length === 0) {
      return {
        success: false,
        error: "Pool has no eligible recipes to spin",
      };
    }

    const winnerRecipeId = selectRecipeByWeight(
      pool.recipes.map((r) => ({
        recipeId: r.recipeId,
        weight: r.weight,
      }))
    );

    const spin = await prisma.rouletteSpin.create({
      data: {
        poolId: pool.id,
        recipeId: winnerRecipeId,
      },
      include: {
        recipe: {
          select: { title: true },
        },
      },
    });

    return {
      success: true,
      data: {
        spinId: spin.id,
        poolId: pool.id,
        recipeId: winnerRecipeId,
        recipeTitle: spin.recipe?.title,
        selectedAt: spin.spunAt,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to spin pool",
    };
  }
}

export async function togglePoolPublic(
  input: TogglePoolPublicInput
): Promise<ActionResponse<{ isPublic: boolean; shareCode: string | null }>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const pool = await prisma.roulettePool.findFirst({
      where: { id: input.poolId, userId: user.id },
      select: { id: true, shareCode: true },
    });

    if (!pool) {
      return { success: false, error: "Pool not found or unauthorized" };
    }

    const shareCode =
      input.isPublic && !pool.shareCode ? generateShareCode() : pool.shareCode;

    const updated = await prisma.roulettePool.update({
      where: { id: pool.id },
      data: {
        isPublic: input.isPublic,
        shareCode,
      },
      select: { isPublic: true, shareCode: true },
    });

    return {
      success: true,
      data: { isPublic: updated.isPublic, shareCode: updated.shareCode },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update pool visibility",
    };
  }
}

export async function cloneSharedPool(
  input: CloneSharedPoolInput
): Promise<ActionResponse<{ poolId: string }>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const source = await prisma.roulettePool.findFirst({
      where: {
        shareCode: input.shareCode,
        isPublic: true,
      },
      include: {
        recipes: {
          select: { recipeId: true, weight: true },
        },
      },
    });

    if (!source) {
      return { success: false, error: "Shared pool not found" };
    }

    const cloned = await prisma.roulettePool.create({
      data: {
        name: `${source.name} (Copy)`,
        userId: user.id,
        recipes: source.recipes.length
          ? {
              create: source.recipes.map((r) => ({
                recipeId: r.recipeId,
                weight: r.weight,
              })),
            }
          : undefined,
      },
    });

    return { success: true, data: { poolId: cloned.id } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to clone shared pool",
    };
  }
}

export async function importPoolFromJson(
  input: ImportPoolFromJsonInput
): Promise<ActionResponse<{ poolId: string; importedCount: number }>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const parsed = parsePoolImport(input.rawJson);
    if (!parsed.valid) {
      return { success: false, error: parsed.error };
    }

    const candidateIds = parsed.data.recipes.map((r) => r.recipeId);
    const publishedRecipes = candidateIds.length
      ? await prisma.recipe.findMany({
          where: {
            id: { in: candidateIds },
            status: "published",
          },
          select: { id: true },
        })
      : [];

    const validIdSet = new Set(publishedRecipes.map((r) => r.id));
    const validEntries = parsed.data.recipes.filter((r) =>
      validIdSet.has(r.recipeId)
    );

    const created = await prisma.roulettePool.create({
      data: {
        name: parsed.data.name,
        userId: user.id,
        recipes: validEntries.length
          ? {
              create: validEntries.map((r) => ({
                recipeId: r.recipeId,
                weight: r.weight,
              })),
            }
          : undefined,
      },
    });

    return {
      success: true,
      data: { poolId: created.id, importedCount: validEntries.length },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to import pool",
    };
  }
}
