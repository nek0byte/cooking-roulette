import Link from "next/link";
import { Clock, ChefHat, ExternalLink, Sparkles } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface SpinResultData {
  spinId: string;
  poolId: string;
  recipeId: string;
  recipeTitle?: string;
  selectedAt: Date | string;
  recipe?: {
    id: string;
    title: string;
    description: string;
    cuisine: string;
    difficulty: string;
    prepTimeMin: number;
    cookTimeMin: number;
    imageUrl?: string | null;
  };
}

interface SpinResultCardProps {
  result: SpinResultData;
}

export function SpinResultCard({ result }: SpinResultCardProps) {
  const recipe = result.recipe;
  const title = recipe?.title || result.recipeTitle || "Selected Recipe";
  const totalTime = recipe ? recipe.prepTimeMin + recipe.cookTimeMin : null;

  return (
    <Card className="border-primary/50 shadow-md bg-linear-to-b from-primary/5 to-card">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5 text-primary text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Spin Result
          </div>
          {recipe && (
            <div className="flex items-center gap-1.5">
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
            </div>
          )}
        </div>
        <CardTitle className="text-xl sm:text-2xl font-bold">{title}</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        {recipe?.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {recipe.description}
          </p>
        )}

        {recipe && (
          <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{totalTime}m total (prep {recipe.prepTimeMin}m, cook {recipe.cookTimeMin}m)</span>
            </div>
            <div className="flex items-center gap-1">
              <ChefHat className="w-3.5 h-3.5" />
              <span>{recipe.difficulty}</span>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-2">
        <Button render={<Link href={`/recipes/${result.recipeId}`} />} className="w-full gap-2">
          View Full Recipe & Instructions
          <ExternalLink className="w-4 h-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
