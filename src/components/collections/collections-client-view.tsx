"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dices, FolderPlus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  convertCollectionToPool,
  createCollection,
  deleteCollection,
  removeRecipeFromCollection,
} from "@/actions/collections";
import type { CollectionSummary } from "@/lib/types/collection";

interface CollectionsClientViewProps {
  initialCollections: CollectionSummary[];
}

export function CollectionsClientView({
  initialCollections,
}: CollectionsClientViewProps) {
  const router = useRouter();
  const [collections, setCollections] =
    useState<CollectionSummary[]>(initialCollections);
  const [newName, setNewName] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    startTransition(async () => {
      const res = await createCollection({ name: trimmed });
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      setCollections((prev) => [
        {
          id: res.data.collectionId,
          name: res.data.name,
          createdAt: new Date(),
          recipes: [],
        },
        ...prev,
      ]);
      setNewName("");
      toast.success(`Created "${res.data.name}"`);
    });
  }

  function handleDeleteCollection(collectionId: string, name: string) {
    startTransition(async () => {
      const res = await deleteCollection({ collectionId });
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      setCollections((prev) => prev.filter((c) => c.id !== collectionId));
      toast.success(`Deleted "${name}"`);
    });
  }

  function handleRemoveRecipe(collectionId: string, recipeId: string) {
    startTransition(async () => {
      const res = await removeRecipeFromCollection({ collectionId, recipeId });
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      setCollections((prev) =>
        prev.map((c) =>
          c.id === collectionId
            ? { ...c, recipes: c.recipes.filter((r) => r.id !== recipeId) }
            : c
        )
      );
      toast.success("Removed recipe from collection");
    });
  }

  function handleSendToRoulette(collectionId: string) {
    startTransition(async () => {
      const res = await convertCollectionToPool({ collectionId });
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success("Created Roulette pool! Redirecting...");
      router.push("/roulette");
    });
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleCreate} className="flex max-w-md gap-2">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New collection name..."
          maxLength={100}
          disabled={isPending}
        />
        <Button type="submit" disabled={isPending || !newName.trim()}>
          <FolderPlus className="h-4 w-4 mr-2" />
          Create
        </Button>
      </form>

      {collections.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <p className="text-muted-foreground">
              You don&apos;t have any collections yet. Create one above or
              bookmark recipes from the catalog.
            </p>
            <Button render={<Link href="/recipes" />}>Browse Recipes</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {collections.map((collection) => (
            <Card key={collection.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {collection.name}
                    <Badge variant="secondary">
                      {collection.recipes.length}{" "}
                      {collection.recipes.length === 1 ? "recipe" : "recipes"}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Created{" "}
                    {new Date(collection.createdAt).toLocaleDateString()}
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending || collection.recipes.length === 0}
                    onClick={() => handleSendToRoulette(collection.id)}
                  >
                    <Dices className="h-4 w-4 mr-1.5" />
                    Send to Roulette
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={isPending}
                    onClick={() =>
                      handleDeleteCollection(collection.id, collection.name)
                    }
                    aria-label={`Delete ${collection.name}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent>
                {collection.recipes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No recipes in this collection yet.{" "}
                    <Link href="/recipes" className="underline">
                      Browse recipes
                    </Link>{" "}
                    to add some.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {collection.recipes.map((recipe) => (
                      <div
                        key={recipe.id}
                        className="flex items-center justify-between gap-2 rounded-md border p-3"
                      >
                        <Link
                          href={`/recipes/${recipe.id}`}
                          className="min-w-0 flex-1 hover:underline"
                        >
                          <p className="truncate text-sm font-medium">
                            {recipe.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {[
                              recipe.difficulty,
                              recipe.prepTimeMin || recipe.cookTimeMin
                                ? `${
                                    (recipe.prepTimeMin ?? 0) +
                                    (recipe.cookTimeMin ?? 0)
                                  }m`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "Recipe"}
                          </p>
                        </Link>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={isPending}
                          onClick={() =>
                            handleRemoveRecipe(collection.id, recipe.id)
                          }
                          aria-label={`Remove ${recipe.title}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
