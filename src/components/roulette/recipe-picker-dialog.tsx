"use client";

import { useState, useMemo } from "react";
import { Search, Plus, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { addRecipeToPool } from "@/actions/roulette";

export interface CatalogRecipe {
  id: string;
  title: string;
  cuisine: string;
  difficulty: string;
  prepTimeMin: number;
  cookTimeMin: number;
}

interface RecipePickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poolId: string | null;
  existingRecipeIds: string[];
  catalogRecipes: CatalogRecipe[];
  onRecipeAdded: () => void;
}

export function RecipePickerDialog({
  open,
  onOpenChange,
  poolId,
  existingRecipeIds,
  catalogRecipes,
  onRecipeAdded,
}: RecipePickerDialogProps) {
  const [search, setSearch] = useState("");
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [weight, setWeight] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredRecipes = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return catalogRecipes;
    return catalogRecipes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.difficulty.toLowerCase().includes(q)
    );
  }, [catalogRecipes, search]);

  async function handleAdd() {
    if (!poolId || !selectedRecipeId) return;

    setIsSubmitting(true);
    const res = await addRecipeToPool({
      poolId,
      recipeId: selectedRecipeId,
      weight: weight > 0 ? weight : 1,
    });
    setIsSubmitting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to add recipe to pool");
      return;
    }

    const rec = catalogRecipes.find((r) => r.id === selectedRecipeId);
    toast.success(`Added "${rec?.title || "Recipe"}" to pool`);
    setSelectedRecipeId(null);
    setWeight(1);
    onOpenChange(false);
    onRecipeAdded();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Add Recipe to Pool</DialogTitle>
          <DialogDescription>
            Search published recipes and set their relative spin weight.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 flex-1 overflow-hidden flex flex-col">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by title, cuisine..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>

          {/* Recipe List */}
          <div className="border rounded-md overflow-y-auto max-h-56 divide-y divide-border">
            {filteredRecipes.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">
                No recipes found matching &quot;{search}&quot;.
              </p>
            ) : (
              filteredRecipes.map((recipe) => {
                const isAlreadyInPool = existingRecipeIds.includes(recipe.id);
                const isSelected = selectedRecipeId === recipe.id;

                return (
                  <button
                    key={recipe.id}
                    type="button"
                    onClick={() => {
                      if (!isAlreadyInPool) {
                        setSelectedRecipeId(isSelected ? null : recipe.id);
                      }
                    }}
                    disabled={isAlreadyInPool}
                    className={`w-full text-left p-2.5 text-xs flex items-center justify-between transition-colors ${
                      isAlreadyInPool
                        ? "opacity-50 cursor-not-allowed bg-muted/20"
                        : isSelected
                        ? "bg-primary/10 border-l-2 border-primary"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium text-foreground truncate text-sm">
                        {recipe.title}
                      </div>
                      <div className="text-muted-foreground flex gap-1.5 mt-0.5">
                        <span>{recipe.cuisine}</span>
                        <span>•</span>
                        <span>{recipe.prepTimeMin + recipe.cookTimeMin}m</span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isAlreadyInPool ? (
                        <Badge variant="outline" className="text-[10px]">
                          Added
                        </Badge>
                      ) : isSelected ? (
                        <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-muted-foreground/30 flex items-center justify-center">
                          <Plus className="w-3 h-3 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Weight selector */}
          {selectedRecipeId && (
            <div className="flex items-center justify-between p-2.5 bg-muted/40 rounded-lg border">
              <div>
                <label className="text-xs font-medium block">Spin Weight</label>
                <span className="text-[11px] text-muted-foreground">
                  Higher weight increases selection probability
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 5].map((w) => (
                  <Button
                    key={w}
                    type="button"
                    variant={weight === w ? "default" : "outline"}
                    size="sm"
                    className="h-7 w-7 p-0 text-xs"
                    onClick={() => setWeight(w)}
                  >
                    {w}x
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleAdd}
            disabled={!selectedRecipeId || isSubmitting}
          >
            {isSubmitting ? "Adding..." : "Add to Pool"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
