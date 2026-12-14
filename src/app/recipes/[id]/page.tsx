import { notFound } from "next/navigation"
import Link from "next/link"
import { Pencil } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { getAuthUser } from "@/lib/auth/session"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ServingsScaler } from "@/components/recipes/servings-scaler"
import { BookmarkButton } from "@/components/recipes/bookmark-button"

interface RecipeDetailPageProps {
  params: Promise<{ id: string }>
}

export const dynamic = "force-dynamic"

export default async function RecipeDetailPage({ params }: RecipeDetailPageProps) {
  const { id } = await params

  const recipe = await prisma.recipe.findUnique({
    where: { id },
    include: {
      ingredients: {
        include: {
          ingredient: true,
        },
      },
    },
  })

  if (!recipe || recipe.status !== "published") {
    notFound()
  }

  const user = await getAuthUser()
  const userCollections = user
    ? await prisma.collection.findMany({
        where: { userId: user.id },
        include: { recipes: { select: { recipeId: true } } },
        orderBy: { createdAt: "desc" },
      })
    : []
  const bookmarkCollections = userCollections.map((c) => ({
    id: c.id,
    name: c.name,
    recipeIds: c.recipes.map((r) => r.recipeId),
  }))

  const instructions = Array.isArray(recipe.instructions)
    ? (recipe.instructions as string[])
    : []

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" render={<Link href="/recipes" />}>
          &larr; Back to Catalog
        </Button>
        <div className="flex items-center gap-2">
          {user && (
            <BookmarkButton
              recipeId={recipe.id}
              collections={bookmarkCollections}
            />
          )}
          {user?.id === recipe.authorId && (
            <Button
              variant="outline"
              size="sm"
              render={<Link href={`/recipes/${recipe.id}/edit`} />}
              className="gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Recipe
            </Button>
          )}
        </div>
      </div>

      <header className="mb-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{recipe.cuisine}</Badge>
          <Badge
            variant={
              recipe.difficulty === "easy"
                ? "default"
                : recipe.difficulty === "medium"
                ? "secondary"
                : "destructive"
            }
          >
            {recipe.difficulty}
          </Badge>
          {recipe.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              #{tag}
            </Badge>
          ))}
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
          {recipe.title}
        </h1>

        <p className="text-lg text-muted-foreground leading-relaxed">
          {recipe.description}
        </p>
      </header>

      <ServingsScaler
        baseServings={recipe.servings}
        prepTimeMin={recipe.prepTimeMin}
        cookTimeMin={recipe.cookTimeMin}
        calories={recipe.calories}
        ingredients={recipe.ingredients}
        instructionsSlot={
          <>
            <h2 className="text-xl font-semibold mb-4">Instructions</h2>
            {instructions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No instructions provided.</p>
            ) : (
              <ol className="space-y-4">
                {instructions.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex gap-4 p-4 rounded-lg bg-card border"
                  >
                    <span className="flex items-center justify-center size-6 rounded-full bg-primary text-primary-foreground text-xs font-bold shrink-0">
                      {idx + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-foreground">{step}</p>
                  </li>
                ))}
              </ol>
            )}
          </>
        }
      />
    </div>
  )
}
