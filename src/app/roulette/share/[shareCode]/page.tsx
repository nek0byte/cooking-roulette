import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SharedPoolView } from "@/components/roulette/shared-pool-view";

export const dynamic = "force-dynamic";

interface SharedPoolPageProps {
  params: Promise<{ shareCode: string }>;
}

export default async function SharedPoolPage({ params }: SharedPoolPageProps) {
  const { shareCode } = await params;

  const pool = await prisma.roulettePool.findFirst({
    where: {
      shareCode,
      isPublic: true,
    },
    include: {
      recipes: {
        include: {
          recipe: {
            select: {
              id: true,
              title: true,
              cuisine: true,
              difficulty: true,
              prepTimeMin: true,
              cookTimeMin: true,
            },
          },
        },
      },
    },
  });

  if (!pool) {
    notFound();
  }

  return (
    <SharedPoolView
      poolName={pool.name}
      shareCode={shareCode}
      recipes={pool.recipes.map((r) => ({
        recipeId: r.recipeId,
        weight: r.weight,
        title: r.recipe.title,
        cuisine: r.recipe.cuisine,
        difficulty: r.recipe.difficulty,
        prepTimeMin: r.recipe.prepTimeMin,
        cookTimeMin: r.recipe.cookTimeMin,
      }))}
    />
  );
}
