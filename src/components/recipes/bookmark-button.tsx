"use client";

import { useState, useTransition } from "react";
import { Bookmark, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  addRecipeToCollection,
  createCollection,
  removeRecipeFromCollection,
} from "@/actions/collections";
import { cn } from "@/lib/utils";

export interface BookmarkCollectionOption {
  id: string;
  name: string;
  recipeIds: string[];
}

interface BookmarkButtonProps {
  recipeId: string;
  collections?: BookmarkCollectionOption[];
  className?: string;
}

export function BookmarkButton({
  recipeId,
  collections: initialCollections = [],
  className,
}: BookmarkButtonProps) {
  const [open, setOpen] = useState(false);
  const [collections, setCollections] =
    useState<BookmarkCollectionOption[]>(initialCollections);
  const [newName, setNewName] = useState("");
  const [isPending, startTransition] = useTransition();

  const isSaved = collections.some((c) => c.recipeIds.includes(recipeId));

  function handleOpen(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setOpen(true);
  }

  function handleToggleCollection(collectionId: string, currentlyIn: boolean) {
    startTransition(async () => {
      const res = currentlyIn
        ? await removeRecipeFromCollection({ collectionId, recipeId })
        : await addRecipeToCollection({ collectionId, recipeId });

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      setCollections((prev) =>
        prev.map((c) => {
          if (c.id !== collectionId) return c;
          return {
            ...c,
            recipeIds: currentlyIn
              ? c.recipeIds.filter((id) => id !== recipeId)
              : [...c.recipeIds, recipeId],
          };
        })
      );
      toast.success(
        currentlyIn ? "Removed from collection" : "Saved to collection"
      );
    });
  }

  function handleCreateCollection(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    startTransition(async () => {
      const created = await createCollection({ name: trimmed });
      if (!created.success) {
        toast.error(created.error);
        return;
      }

      const added = await addRecipeToCollection({
        collectionId: created.data.collectionId,
        recipeId,
      });

      if (!added.success) {
        toast.error(added.error);
        return;
      }

      setCollections((prev) => [
        {
          id: created.data.collectionId,
          name: created.data.name,
          recipeIds: [recipeId],
        },
        ...prev,
      ]);
      setNewName("");
      toast.success(`Saved to "${created.data.name}"`);
    });
  }

  return (
    <>
      <Button
        type="button"
        variant={isSaved ? "default" : "outline"}
        size="icon-sm"
        className={cn("shrink-0", className)}
        onClick={handleOpen}
        aria-label={isSaved ? "Manage saved collections" : "Save to collection"}
        title={isSaved ? "Saved in collection" : "Save to collection"}
      >
        <Bookmark className={cn("h-4 w-4", isSaved && "fill-current")} />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="sm:max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          <DialogHeader>
            <DialogTitle>Save to Collection</DialogTitle>
            <DialogDescription>
              Add this recipe to an existing collection or create a new one.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateCollection} className="flex gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New collection name..."
              maxLength={100}
              disabled={isPending}
            />
            <Button type="submit" disabled={isPending || !newName.trim()}>
              <Plus className="h-4 w-4 mr-1" />
              Create
            </Button>
          </form>

          <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto">
            {collections.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No collections yet. Create one above.
              </p>
            ) : (
              collections.map((col) => {
                const inCol = col.recipeIds.includes(recipeId);
                return (
                  <button
                    key={col.id}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleCollection(col.id, inCol)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition-colors",
                      inCol
                        ? "border-primary bg-primary/10 font-medium"
                        : "hover:bg-muted"
                    )}
                  >
                    <span className="truncate">{col.name}</span>
                    {inCol && <Check className="h-4 w-4 text-primary shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
