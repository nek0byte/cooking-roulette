import Link from "next/link"
import { Plus } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { RecipeCard } from "@/components/recipes/recipe-card"
import { RecipeFilters } from "@/components/recipes/recipe-filters"
import type { Prisma } from "@prisma/client"

export const dynamic = "force-dynamic"

interface RecipesPageProps {
  searchParams: Promise<{
    q?: string
    cuisine?: string
    difficulty?: string
  }>
}

export default async function RecipesPage({ searchParams }: RecipesPageProps) {
  const params = await searchParams
  const q = params.q?.trim()
  const cuisine = params.cuisine?.trim()
  const difficulty = params.difficulty?.trim()

  const where: Prisma.RecipeWhereInput = {
    status: "published",
    ...(q && {
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(cuisine && {
      cuisine: { equals: cuisine, mode: "insensitive" },
    }),
    ...(difficulty && {
      difficulty: { equals: difficulty, mode: "insensitive" },
    }),
  }

  const recipes = await prisma.recipe.findMany({
    where,
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="container max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Recipe Catalog</h1>
          <p className="text-muted-foreground">
            Explore delicious recipes curated for daily cooking and roulette spins.
          </p>
        </div>
        <Button render={<Link href="/recipes/new" />} size="sm" className="gap-1.5 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          New Recipe
        </Button>
      </div>

      <RecipeFilters />

      {recipes.length === 0 ? (
        <div className="flex flex-col items-center justify-center border border-dashed rounded-lg p-12 text-center">
          <h3 className="text-lg font-semibold mb-1">No recipes found</h3>
          <p className="text-sm text-muted-foreground">
            {q || cuisine || difficulty
              ? "No published recipes match your filter criteria. Try adjusting or clearing your filters."
              : "There are currently no published recipes available in the catalog."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              id={recipe.id}
              title={recipe.title}
              description={recipe.description}
              cuisine={recipe.cuisine}
              difficulty={recipe.difficulty}
              prepTimeMin={recipe.prepTimeMin}
              cookTimeMin={recipe.cookTimeMin}
            />
          ))}
        </div>
      )}
    </div>
  )
}
