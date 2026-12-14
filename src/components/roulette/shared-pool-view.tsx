"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CopyPlus, Clock, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cloneSharedPool } from "@/actions/roulette";
import { computeWheelSlices } from "@/lib/roulette/wheel-math";

interface SharedPoolRecipe {
  recipeId: string;
  weight: number;
  title: string;
  cuisine: string;
  difficulty: string;
  prepTimeMin: number;
  cookTimeMin: number;
}

interface SharedPoolViewProps {
  poolName: string;
  shareCode: string;
  recipes: SharedPoolRecipe[];
}

export function SharedPoolView({
  poolName,
  shareCode,
  recipes,
}: SharedPoolViewProps) {
  const router = useRouter();
  const [isCloning, setIsCloning] = useState(false);

  const slices = computeWheelSlices(
    recipes.map((r) => ({
      recipeId: r.recipeId,
      title: r.title,
      weight: r.weight,
    }))
  );

  async function handleClone() {
    setIsCloning(true);
    const res = await cloneSharedPool({ shareCode });
    setIsCloning(false);

    if (!res.success) {
      if (res.error === "Unauthorized") {
        toast.error("Please sign in to clone this pool");
        router.push("/login");
        return;
      }
      toast.error(res.error || "Failed to clone pool");
      return;
    }

    toast.success(`Cloned "${poolName}" to your pools`);
    router.push("/roulette");
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2">
            Shared Roulette Pool
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight">{poolName}</h1>
          <p className="text-sm text-muted-foreground">
            {recipes.length} candidate recipe{recipes.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button onClick={handleClone} disabled={isCloning} className="gap-2">
          <CopyPlus className="h-4 w-4" />
          {isCloning ? "Cloning..." : "Clone to My Pools"}
        </Button>
      </div>

      {slices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Wheel Preview</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <svg
              width={200}
              height={200}
              viewBox="-100 -100 200 200"
              aria-label="Shared pool wheel preview"
              className="shrink-0"
            >
              {slices.map((slice) => {
                const startRad = ((slice.startAngle - 90) * Math.PI) / 180;
                const endRad = ((slice.endAngle - 90) * Math.PI) / 180;
                const x1 = Math.cos(startRad) * 95;
                const y1 = Math.sin(startRad) * 95;
                const x2 = Math.cos(endRad) * 95;
                const y2 = Math.sin(endRad) * 95;
                const largeArc = slice.endAngle - slice.startAngle > 180 ? 1 : 0;

                return (
                  <path
                    key={slice.recipeId}
                    d={`M 0 0 L ${x1} ${y1} A 95 95 0 ${largeArc} 1 ${x2} ${y2} Z`}
                    fill={slice.color}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                );
              })}
            </svg>

            <div className="grid w-full gap-2">
              {slices.map((slice) => {
                const recipe = recipes.find((r) => r.recipeId === slice.recipeId);
                return (
                  <div
                    key={slice.recipeId}
                    className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <Link
                        href={`/recipes/${slice.recipeId}`}
                        className="truncate font-medium hover:underline"
                      >
                        {slice.title}
                      </Link>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
                      {recipe && (
                        <span className="hidden sm:inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {recipe.prepTimeMin + recipe.cookTimeMin}m
                        </span>
                      )}
                      <span>Weight {slice.weight}</span>
                      <Badge variant="outline">
                        {slice.percentage.toFixed(1)}%
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {recipes.length === 0 && (
        <Card className="p-8 text-center">
          <Utensils className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            This shared pool has no recipes yet.
          </p>
        </Card>
      )}
    </div>
  );
}
