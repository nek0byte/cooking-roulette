"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PoolManager, type PoolItem } from "./pool-manager";
import { RecipePickerDialog, type CatalogRecipe } from "./recipe-picker-dialog";
import { SpinWheel } from "./spin-wheel";
import { SpinResultCard, type SpinResultData } from "./spin-result-card";
import { SpinHistoryList } from "./spin-history-list";
import type { SpinResult } from "@/lib/types/roulette";

interface RouletteClientViewProps {
  initialPools: PoolItem[];
  catalogRecipes: CatalogRecipe[];
}

export function RouletteClientView({
  initialPools,
  catalogRecipes,
}: RouletteClientViewProps) {
  const router = useRouter();
  const [selectedPoolId, setSelectedPoolId] = useState<string | null>(
    initialPools[0]?.id || null
  );
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [latestResult, setLatestResult] = useState<SpinResultData | null>(null);

  const activePool =
    initialPools.find((p) => p.id === selectedPoolId) || initialPools[0] || null;

  const activePoolRecipes = activePool?.recipes || [];
  const existingRecipeIds = activePoolRecipes.map((r) => r.recipeId);

  function handleSpinCompleted(result: SpinResult) {
    const matched = catalogRecipes.find((r) => r.id === result.recipeId);
    const poolRecipe = activePoolRecipes.find(
      (r) => r.recipeId === result.recipeId
    )?.recipe;

    const recipeDetails = poolRecipe || matched;

    setLatestResult({
      spinId: result.spinId,
      poolId: result.poolId,
      recipeId: result.recipeId,
      recipeTitle: result.recipeTitle || recipeDetails?.title,
      selectedAt: result.selectedAt,
      recipe: recipeDetails
        ? {
            id: recipeDetails.id,
            title: recipeDetails.title,
            description: "description" in recipeDetails && typeof recipeDetails.description === "string" ? recipeDetails.description : "",
            cuisine: recipeDetails.cuisine,
            difficulty: recipeDetails.difficulty,
            prepTimeMin: recipeDetails.prepTimeMin,
            cookTimeMin: recipeDetails.cookTimeMin,
          }
        : undefined,
    });

    router.refresh();
  }

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Top Banner / Hero */}
      <div className="border-b pb-6">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Cooking Roulette
        </h1>
        <p className="text-muted-foreground text-sm max-w-2xl">
          End decision fatigue. Create recipe pools, configure selection weights, and spin the wheel to decide what to cook tonight.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Spin Wheel + Result + History */}
        <div className="lg:col-span-7 space-y-6">
          <SpinWheel
            poolId={activePool?.id || null}
            poolName={activePool?.name}
            recipes={activePoolRecipes}
            onSpinCompleted={handleSpinCompleted}
          />

          {latestResult && (
            <div className="animate-in fade-in-50 slide-in-from-bottom-2 duration-300">
              <SpinResultCard result={latestResult} />
            </div>
          )}

          {activePool?.spins && activePool.spins.length > 0 && (
            <SpinHistoryList
              spins={activePool.spins.map((s) => {
                const rec = catalogRecipes.find((cr) => cr.id === s.recipeId);
                return {
                  id: s.id,
                  recipeId: s.recipeId,
                  spunAt: s.spunAt,
                  recipe: rec
                    ? {
                        id: rec.id,
                        title: rec.title,
                        cuisine: rec.cuisine,
                      }
                    : undefined,
                };
              })}
            />
          )}
        </div>

        {/* Right Column: Pool Manager */}
        <div className="lg:col-span-5">
          <PoolManager
            pools={initialPools}
            activePoolId={activePool?.id || null}
            onSelectPool={(id) => {
              setSelectedPoolId(id);
              setLatestResult(null);
            }}
            onOpenAddRecipeDialog={() => setIsPickerOpen(true)}
            onPoolsChange={() => router.refresh()}
          />
        </div>
      </div>

      {/* Recipe Picker Modal */}
      <RecipePickerDialog
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        poolId={activePool?.id || null}
        existingRecipeIds={existingRecipeIds}
        catalogRecipes={catalogRecipes}
        onRecipeAdded={() => router.refresh()}
      />
    </div>
  );
}
