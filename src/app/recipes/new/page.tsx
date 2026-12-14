import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { RecipeForm } from "@/components/recipes/recipe-form";

export const dynamic = "force-dynamic";

export default async function NewRecipePage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="container max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Button variant="ghost" size="sm" render={<Link href="/recipes" />}>
          &larr; Back to Catalog
        </Button>
      </div>

      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Create New Recipe
        </h1>
        <p className="text-muted-foreground">
          Add ingredients, step-by-step instructions, and save as draft or
          publish to the catalog.
        </p>
      </div>

      <RecipeForm mode="create" />
    </div>
  );
}
