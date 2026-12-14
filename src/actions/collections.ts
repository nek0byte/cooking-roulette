"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/session";
import type { ActionResponse } from "@/lib/types/roulette";
import type {
  CollectionRecipeInput,
  ConvertCollectionToPoolInput,
  CreateCollectionInput,
  DeleteCollectionInput,
} from "@/lib/types/collection";

export async function createCollection(
  input: CreateCollectionInput
): Promise<ActionResponse<{ collectionId: string; name: string }>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const trimmedName = input.name?.trim();
    if (!trimmedName || trimmedName.length < 1 || trimmedName.length > 100) {
      return {
        success: false,
        error: "Collection name must be between 1 and 100 characters",
      };
    }

    const collection = await prisma.collection.create({
      data: {
        name: trimmedName,
        userId: user.id,
      },
    });

    revalidatePath("/collections");
    return {
      success: true,
      data: { collectionId: collection.id, name: collection.name },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create collection",
    };
  }
}

export async function deleteCollection(
  input: DeleteCollectionInput
): Promise<ActionResponse<void>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const existing = await prisma.collection.findFirst({
      where: { id: input.collectionId, userId: user.id },
    });

    if (!existing) {
      return { success: false, error: "Collection not found or unauthorized" };
    }

    await prisma.collection.deleteMany({
      where: { id: input.collectionId, userId: user.id },
    });

    revalidatePath("/collections");
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete collection",
    };
  }
}

export async function addRecipeToCollection(
  input: CollectionRecipeInput
): Promise<ActionResponse<void>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const collection = await prisma.collection.findFirst({
      where: { id: input.collectionId, userId: user.id },
    });

    if (!collection) {
      return { success: false, error: "Collection not found or unauthorized" };
    }

    const recipe = await prisma.recipe.findFirst({
      where: { id: input.recipeId, status: "published" },
    });

    if (!recipe) {
      return { success: false, error: "Recipe not found" };
    }

    await prisma.collectionRecipe.upsert({
      where: {
        collectionId_recipeId: {
          collectionId: input.collectionId,
          recipeId: input.recipeId,
        },
      },
      create: {
        collectionId: input.collectionId,
        recipeId: input.recipeId,
      },
      update: {},
    });

    revalidatePath("/collections");
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to add recipe to collection",
    };
  }
}

export async function removeRecipeFromCollection(
  input: CollectionRecipeInput
): Promise<ActionResponse<void>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const collection = await prisma.collection.findFirst({
      where: { id: input.collectionId, userId: user.id },
    });

    if (!collection) {
      return { success: false, error: "Collection not found or unauthorized" };
    }

    await prisma.collectionRecipe.deleteMany({
      where: {
        collectionId: input.collectionId,
        recipeId: input.recipeId,
      },
    });

    revalidatePath("/collections");
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to remove recipe from collection",
    };
  }
}

export async function convertCollectionToPool(
  input: ConvertCollectionToPoolInput
): Promise<ActionResponse<{ poolId: string }>> {
  try {
    const user = await getAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const collection = await prisma.collection.findFirst({
      where: { id: input.collectionId, userId: user.id },
      include: {
        recipes: {
          select: { recipeId: true },
        },
      },
    });

    if (!collection) {
      return { success: false, error: "Collection not found or unauthorized" };
    }

    if (collection.recipes.length === 0) {
      return { success: false, error: "Collection has no recipes to convert" };
    }

    const targetPoolName = input.poolName?.trim() || collection.name;

    const pool = await prisma.roulettePool.create({
      data: {
        name: targetPoolName,
        userId: user.id,
        recipes: {
          create: collection.recipes.map((r) => ({
            recipeId: r.recipeId,
            weight: 1,
          })),
        },
      },
    });

    revalidatePath("/roulette");
    return { success: true, data: { poolId: pool.id } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to convert collection to roulette pool",
    };
  }
}
