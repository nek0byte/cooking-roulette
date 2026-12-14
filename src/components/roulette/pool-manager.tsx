"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, Trash2, BookOpen, Layers, ChevronUp, ChevronDown, Share2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  createPool,
  removeRecipeFromPool,
  updateRecipeWeight,
  deletePool,
  importPoolFromJson,
} from "@/actions/roulette";
import { PoolShareDialog } from "./pool-share-dialog";

export interface PoolRecipeItem {
  recipeId: string;
  weight: number;
  recipe: {
    id: string;
    title: string;
    cuisine: string;
    difficulty: string;
    prepTimeMin: number;
    cookTimeMin: number;
    imageUrl?: string | null;
  };
}

export interface PoolItem {
  id: string;
  name: string;
  isPublic?: boolean;
  shareCode?: string | null;
  createdAt: Date | string;
  recipes: PoolRecipeItem[];
  spins?: { id: string; recipeId: string; spunAt: Date | string }[];
}

interface PoolManagerProps {
  pools: PoolItem[];
  activePoolId: string | null;
  onSelectPool: (poolId: string) => void;
  onOpenAddRecipeDialog: () => void;
  onPoolsChange: () => void;
}

export function PoolManager({
  pools,
  activePoolId,
  onSelectPool,
  onOpenAddRecipeDialog,
  onPoolsChange,
}: PoolManagerProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [newPoolName, setNewPoolName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRemoving, setIsRemoving] = useState<string | null>(null);

  const activePool = pools.find((p) => p.id === activePoolId) || pools[0] || null;

  async function handleCreatePool(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newPoolName.trim();
    if (!trimmed) {
      toast.error("Please provide a pool name");
      return;
    }

    setIsSubmitting(true);
    const res = await createPool({ name: trimmed });
    setIsSubmitting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to create pool");
      return;
    }

    toast.success(`Pool "${trimmed}" created!`);
    setNewPoolName("");
    setIsCreateOpen(false);
    onPoolsChange();
    if (res.data?.poolId) {
      onSelectPool(res.data.poolId);
    }
  }

  async function handleRemoveRecipe(recipeId: string, recipeTitle: string) {
    if (!activePool) return;

    setIsRemoving(recipeId);
    const res = await removeRecipeFromPool({
      poolId: activePool.id,
      recipeId,
    });
    setIsRemoving(null);

    if (!res.success) {
      toast.error(res.error || "Failed to remove recipe");
      return;
    }

    toast.success(`Removed "${recipeTitle}" from pool`);
    onPoolsChange();
  }

  async function handleUpdateWeight(recipeId: string, newWeight: number) {
    if (!activePool) return;
    if (newWeight < 1 || newWeight > 5) return;

    const res = await updateRecipeWeight({
      poolId: activePool.id,
      recipeId,
      weight: newWeight,
    });

    if (!res.success) {
      toast.error(res.error || "Failed to update weight");
      return;
    }

    onPoolsChange();
  }

  async function handleDeletePool() {
    if (!activePool) return;
    if (!window.confirm(`Are you sure you want to delete pool "${activePool.name}"?`)) {
      return;
    }

    const res = await deletePool({ poolId: activePool.id });
    if (!res.success) {
      toast.error(res.error || "Failed to delete pool");
      return;
    }

    toast.success(`Deleted pool "${activePool.name}"`);
    onPoolsChange();
  }

  async function handleImportJson(e: React.FormEvent) {
    e.preventDefault();
    if (!importJson.trim()) {
      toast.error("Please paste pool JSON");
      return;
    }

    setIsImporting(true);
    const res = await importPoolFromJson({ rawJson: importJson });
    setIsImporting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to import pool");
      return;
    }

    toast.success(`Imported pool with ${res.data.importedCount} recipe(s)`);
    setImportJson("");
    setIsImportOpen(false);
    onPoolsChange();
    onSelectPool(res.data.poolId);
  }

  return (
    <div className="space-y-6">
      {/* Pool Selector Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Roulette Pools</h2>
          <p className="text-sm text-muted-foreground">
            Manage your recipe candidate lists and spin weights.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activePool && (
            <Button
              onClick={() => setIsShareOpen(true)}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <Share2 className="w-4 h-4" />
              Share / Export
            </Button>
          )}
          <Button
            onClick={() => setIsImportOpen(true)}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </Button>
          <Button onClick={() => setIsCreateOpen(true)} size="sm" className="gap-2">
            <Plus className="w-4 h-4" />
            Create Pool
          </Button>
        </div>
      </div>

      {/* Pools Tabs / Switcher */}
      {pools.length === 0 ? (
        <Card className="border-dashed p-8 text-center">
          <Layers className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base mb-1">No Pools Yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Create your first pool to start selecting recipes for roulette.
          </p>
          <Button onClick={() => setIsCreateOpen(true)} size="sm">
            Create First Pool
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            {pools.map((p) => {
              const isActive = p.id === (activePool?.id ?? "");
              return (
                <button
                  key={p.id}
                  onClick={() => onSelectPool(p.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg border transition-all whitespace-nowrap flex items-center gap-2 ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "bg-card hover:bg-accent text-foreground border-border"
                  }`}
                >
                  <span>{p.name}</span>
                  <Badge
                    variant={isActive ? "outline" : "secondary"}
                    className={isActive ? "border-primary-foreground/30 text-primary-foreground text-xs px-1.5 py-0" : "text-xs px-1.5 py-0"}
                  >
                    {p.recipes.length}
                  </Badge>
                </button>
              );
            })}
          </div>

          {/* Active Pool Content */}
          {activePool && (() => {
            const totalWeight = activePool.recipes.reduce((sum, r) => sum + Math.max(1, r.weight), 0);
            return (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between py-4">
                  <div>
                    <CardTitle className="text-lg">{activePool.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {activePool.recipes.length} recipes in this pool (total weight: {totalWeight}x)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={onOpenAddRecipeDialog}
                      variant="outline"
                      size="sm"
                      className="gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Add Recipe
                    </Button>
                    <Button
                      onClick={handleDeletePool}
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 cursor-pointer"
                      title="Delete pool"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 pt-0">
                  {activePool.recipes.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground border border-dashed rounded-lg">
                      <p className="mb-2">This pool is empty.</p>
                      <Button
                        variant="link"
                        size="sm"
                        onClick={onOpenAddRecipeDialog}
                        className="text-primary font-medium"
                      >
                        + Add recipes from catalog
                      </Button>
                    </div>
                  ) : (
                    <div className="divide-y divide-border rounded-lg border">
                      {activePool.recipes.map((item) => {
                        const oddsPct = totalWeight > 0 ? Math.round((item.weight / totalWeight) * 100) : 0;
                        return (
                          <div
                            key={item.recipeId}
                            className="flex items-center justify-between p-3 gap-3 hover:bg-muted/40 transition-colors"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <Link
                                  href={`/recipes/${item.recipe.id}`}
                                  className="font-medium text-sm hover:underline truncate"
                                >
                                  {item.recipe.title}
                                </Link>
                                <Badge variant="secondary" className="text-xs shrink-0">
                                  {item.recipe.cuisine}
                                </Badge>
                                <Badge variant="outline" className="text-[11px] font-mono shrink-0">
                                  {oddsPct}% odds
                                </Badge>
                              </div>
                              <div className="text-xs text-muted-foreground mt-0.5 flex gap-2">
                                <span>Weight: {item.weight}x</span>
                                <span>•</span>
                                <span>{item.recipe.prepTimeMin + item.recipe.cookTimeMin} mins</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {/* Weight stepper */}
                              <div className="flex items-center border rounded-md overflow-hidden bg-background">
                                <button
                                  type="button"
                                  disabled={item.weight <= 1}
                                  onClick={() => handleUpdateWeight(item.recipeId, item.weight - 1)}
                                  className="px-1.5 py-1 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                                  title="Decrease weight"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-1 text-xs font-semibold select-none min-w-[18px] text-center">
                                  {item.weight}x
                                </span>
                                <button
                                  type="button"
                                  disabled={item.weight >= 5}
                                  onClick={() => handleUpdateWeight(item.recipeId, item.weight + 1)}
                                  className="px-1.5 py-1 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                                  title="Increase weight"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <Button
                                render={<Link href={`/recipes/${item.recipe.id}`} />}
                                variant="ghost"
                                size="icon-sm"
                                title="View recipe"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span className="sr-only">View</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Remove from pool"
                                disabled={isRemoving === item.recipeId}
                                onClick={() =>
                                  handleRemoveRecipe(item.recipeId, item.recipe.title)
                                }
                                className="text-destructive hover:bg-destructive/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span className="sr-only">Remove</span>
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })()}
        </div>
      )}

      {/* Create Pool Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Roulette Pool</DialogTitle>
            <DialogDescription>
              Create a named collection of recipes for roulette spins (e.g. &quot;Weeknight Dinners&quot;, &quot;Quick Lunches&quot;).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePool} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label htmlFor="pool-name" className="text-sm font-medium">
                Pool Name
              </label>
              <Input
                id="pool-name"
                placeholder="e.g. Quick Dinners"
                value={newPoolName}
                onChange={(e) => setNewPoolName(e.target.value)}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !newPoolName.trim()}>
                {isSubmitting ? "Creating..." : "Create Pool"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {activePool && (
        <PoolShareDialog
          key={activePool.id}
          pool={activePool}
          open={isShareOpen}
          onOpenChange={setIsShareOpen}
          onPoolsChange={onPoolsChange}
        />
      )}

      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Import Pool from JSON</DialogTitle>
            <DialogDescription>
              Paste exported pool JSON to create a new pool with matching published recipes.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleImportJson} className="space-y-4 py-2">
            <textarea
              className="w-full min-h-[140px] rounded-md border bg-background px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder='{"version":1,"name":"My Pool","recipes":[{"recipeId":"...","weight":1}]}'
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsImportOpen(false)}
                disabled={isImporting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isImporting || !importJson.trim()}>
                {isImporting ? "Importing..." : "Import Pool"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
