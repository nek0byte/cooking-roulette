import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { CollectionsClientView } from "@/components/collections/collections-client-view";
import type { CollectionSummary } from "@/lib/types/collection";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const rows = await prisma.collection.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      recipes: {
        orderBy: { addedAt: "desc" },
        include: {
          recipe: {
            select: {
              id: true,
              title: true,
              imageUrl: true,
              prepTimeMin: true,
              cookTimeMin: true,
              difficulty: true,
            },
          },
        },
      },
    },
  });

  const collections: CollectionSummary[] = rows.map((col) => ({
    id: col.id,
    name: col.name,
    createdAt: col.createdAt,
    recipes: col.recipes.map((cr) => ({
      id: cr.recipe.id,
      title: cr.recipe.title,
      imageUrl: cr.recipe.imageUrl,
      prepTimeMin: cr.recipe.prepTimeMin,
      cookTimeMin: cr.recipe.cookTimeMin,
      difficulty: cr.recipe.difficulty,
      addedAt: cr.addedAt,
    })),
  }));

  return (
    <main className="container mx-auto max-w-5xl px-4 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Collections</h1>
        <p className="text-muted-foreground mt-1">
          Organize your saved recipes and turn any collection into a Roulette
          pool.
        </p>
      </div>

      <CollectionsClientView initialCollections={collections} />
    </main>
  );
}
