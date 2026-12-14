import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth/session";
import {
  DIFFICULTY_OPTIONS,
  type RecipeInitialData,
} from "@/lib/types/recipe";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RecipeForm } from "@/components/recipes/recipe-form";

interface EditRecipePageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function EditRecipePage({ params }: EditRecipePageProps) {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;

  const recipe = await prisma.recipe.findUnique({
    where: { id },
    include: {
      ingredients: {
        include: {
          ingredient: true,
        },
      },
    },
  });

  if (!recipe) {
    notFound();
  }

  if (recipe.authorId !== user.id) {
    return (
      <div className="container max-w-2xl mx-auto px-4 py-16">
        <Card className="border-destructive/30">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <ShieldAlert className="size-6" />
            </div>
            <CardTitle className="text-2xl">403 — Forbidden</CardTitle>
            <CardDescription>
              Only the original author can edit or delete this recipe.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3 pt-2">
            <Button variant="outline" render={<Link href="/recipes" />}>
              Back to Catalog
            </Button>
            {recipe.status === "published" && (
              <Button render={<Link href={`/recipes/${recipe.id}`} />}>
                View Recipe
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const difficulty = (DIFFICULTY_OPTIONS as readonly string[]).includes(
    recipe.difficulty
  )
    ? (recipe.difficulty as (typeof DIFFICULTY_OPTIONS)[number])
    : "medium";

  const status = recipe.status === "published" ? "published" : "draft";

  const instructions = Array.isArray(recipe.instructions)
    ? recipe.instructions.filter(
        (step): step is string => typeof step === "string"
      )
    : [];

  const initialData: RecipeInitialData = {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description,
    cuisine: recipe.cuisine,
    difficulty,
    prepTimeMin: recipe.prepTimeMin,
    cookTimeMin: recipe.cookTimeMin,
    servings: recipe.servings,
    calories: recipe.calories,
    imageUrl: recipe.imageUrl,
    tags: recipe.tags,
    status,
    ingredients: recipe.ingredients.map((item) => ({
      name: item.ingredient.name,
      quantity: item.quantity ?? "",
      optional: item.optional,
    })),
    instructions,
  };

  return (
    <div className="container max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          render={
            <Link
              href={
                recipe.status === "published"
                  ? `/recipes/${recipe.id}`
                  : "/recipes"
              }
            />
          }
        >
          &larr; {recipe.status === "published" ? "Back to Recipe" : "Back to Catalog"}
        </Button>
      </div>

      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Edit Recipe</h1>
        <p className="text-muted-foreground">
          Update recipe details, ingredients, instructions, or publishing
          status.
        </p>
      </div>

      <RecipeForm mode="edit" initialData={initialData} />
    </div>
  );
}
