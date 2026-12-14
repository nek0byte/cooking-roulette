import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { RouletteClientView } from "@/components/roulette/roulette-client-view";

export const dynamic = "force-dynamic";

export default async function RoulettePage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  // Fetch user pools with recipes and recent spins
  const pools = await prisma.roulettePool.findMany({
    where: {
      userId: user.id,
    },
    include: {
      recipes: {
        include: {
          recipe: {
            select: {
              id: true,
              title: true,
              description: true,
              cuisine: true,
              difficulty: true,
              prepTimeMin: true,
              cookTimeMin: true,
              imageUrl: true,
            },
          },
        },
      },
      spins: {
        orderBy: {
          spunAt: "desc",
        },
        take: 10,
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  // Fetch all published recipes for the recipe picker catalog
  const catalogRecipes = await prisma.recipe.findMany({
    where: {
      status: "published",
    },
    select: {
      id: true,
      title: true,
      description: true,
      cuisine: true,
      difficulty: true,
      prepTimeMin: true,
      cookTimeMin: true,
    },
    orderBy: {
      title: "asc",
    },
  });

  return (
    <RouletteClientView
      initialPools={pools}
      catalogRecipes={catalogRecipes}
    />
  );
}
