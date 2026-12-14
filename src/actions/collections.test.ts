import { describe, it, expect, vi, beforeEach } from "vitest";
import {
    createCollection,
    deleteCollection,
    addRecipeToCollection,
    removeRecipeFromCollection,
    convertCollectionToPool,
} from "./collections";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/session";

vi.mock("next/cache", () => ({
    revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
    getAuthUser: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
    prisma: {
        collection: {
            create: vi.fn(),
            findFirst: vi.fn(),
            deleteMany: vi.fn(),
        },
        recipe: {
            findFirst: vi.fn(),
        },
        collectionRecipe: {
            upsert: vi.fn(),
            deleteMany: vi.fn(),
        },
        roulettePool: {
            create: vi.fn(),
        },
    },
}));

const mockUser = { id: "user-1", email: "coolahhchef@typeshi.com" };

describe("collections actions", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("authentication", () => {
        it("rejects unauthenticated calls across all actions", async () => {
            vi.mocked(getAuthUser).mockResolvedValue(null);

            expect(await createCollection({ name: "Favorites" })).toEqual({
                success: false,
                error: "Unauthorized",
            });
            expect(await deleteCollection({ collectionId: "col-1" })).toEqual({
                success: false,
                error: "Unauthorized",
            });
            expect(
                await addRecipeToCollection({ collectionId: "col-1", recipeId: "rec-1" })
            ).toEqual({
                success: false,
                error: "Unauthorized",
            });
            expect(
                await removeRecipeFromCollection({
                    collectionId: "col-1",
                    recipeId: "rec-1",
                })
            ).toEqual({
                success: false,
                error: "Unauthorized",
            });
            expect(await convertCollectionToPool({ collectionId: "col-1" })).toEqual({
                success: false,
                error: "Unauthorized",
            });
        });
    });

    describe("ownership isolation", () => {
        beforeEach(() => {
            vi.mocked(getAuthUser).mockResolvedValue(mockUser as never);
            vi.mocked(prisma.collection.findFirst).mockResolvedValue(null);
        });

        it("prevents adding recipes to a collection owned by another user", async () => {
            const res = await addRecipeToCollection({
                collectionId: "other-col",
                recipeId: "rec-1",
            });

            expect(prisma.collection.findFirst).toHaveBeenCalledWith({
                where: { id: "other-col", userId: "user-1" },
            });
            expect(res).toEqual({
                success: false,
                error: "Collection not found or unauthorized",
            });
            expect(prisma.collectionRecipe.upsert).not.toHaveBeenCalled();
        });

        it("prevents converting a collection owned by another user", async () => {
            const res = await convertCollectionToPool({
                collectionId: "other-col",
            });

            expect(prisma.collection.findFirst).toHaveBeenCalledWith({
                where: { id: "other-col", userId: "user-1" },
                include: { recipes: { select: { recipeId: true } } },
            });
            expect(res).toEqual({
                success: false,
                error: "Collection not found or unauthorized",
            });
            expect(prisma.roulettePool.create).not.toHaveBeenCalled();
        });

        it("prevents deleting a collection owned by another user", async () => {
            const res = await deleteCollection({ collectionId: "other-col" });
            expect(res).toEqual({
                success: false,
                error: "Collection not found or unauthorized",
            });
            expect(prisma.collection.deleteMany).not.toHaveBeenCalled();
        });
    });

    describe("convertCollectionToPool", () => {
        it("clones collection recipes with weight 1 into a new RoulettePool", async () => {
            vi.mocked(getAuthUser).mockResolvedValue(mockUser as never);
            vi.mocked(prisma.collection.findFirst).mockResolvedValue({
                id: "col-1",
                name: "Weeknight Dinners",
                userId: "user-1",
                recipes: [{ recipeId: "rec-1" }, { recipeId: "rec-2" }],
            } as never);
            vi.mocked(prisma.roulettePool.create).mockResolvedValue({
                id: "pool-99",
            } as never);

            const res = await convertCollectionToPool({ collectionId: "col-1" });

            expect(prisma.roulettePool.create).toHaveBeenCalledWith({
                data: {
                    name: "Weeknight Dinners",
                    userId: "user-1",
                    recipes: {
                        create: [
                            { recipeId: "rec-1", weight: 1 },
                            { recipeId: "rec-2", weight: 1 },
                        ],
                    },
                },
            });
            expect(res).toEqual({ success: true, data: { poolId: "pool-99" } });
        });

        it("uses custom poolName when provided", async () => {
            vi.mocked(getAuthUser).mockResolvedValue(mockUser as never);
            vi.mocked(prisma.collection.findFirst).mockResolvedValue({
                id: "col-1",
                name: "Weeknight Dinners",
                userId: "user-1",
                recipes: [{ recipeId: "rec-1" }],
            } as never);
            vi.mocked(prisma.roulettePool.create).mockResolvedValue({
                id: "pool-100",
            } as never);

            const res = await convertCollectionToPool({
                collectionId: "col-1",
                poolName: "  Friday Spin  ",
            });

            expect(prisma.roulettePool.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({ name: "Friday Spin" }),
                })
            );
            expect(res).toEqual({ success: true, data: { poolId: "pool-100" } });
        });
    });
});
