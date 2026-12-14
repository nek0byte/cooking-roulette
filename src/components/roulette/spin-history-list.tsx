import Link from "next/link";
import { History, Clock, ExternalLink } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface SpinHistoryEntry {
  id: string;
  recipeId: string;
  spunAt: Date | string;
  recipe?: {
    id: string;
    title: string;
    cuisine: string;
  };
}

interface SpinHistoryListProps {
  spins: SpinHistoryEntry[];
}

export function SpinHistoryList({ spins }: SpinHistoryListProps) {
  if (spins.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="py-3 px-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-muted-foreground" />
          <CardTitle className="text-base font-medium">Recent Spins</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0">
        <div className="divide-y divide-border rounded-lg border text-sm">
          {spins.slice(0, 5).map((spin) => {
            const date = new Date(spin.spunAt);
            const formattedDate = !isNaN(date.getTime())
              ? date.toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Recently";

            return (
              <div
                key={spin.id}
                className="flex items-center justify-between p-2.5 hover:bg-muted/40 transition-colors"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/recipes/${spin.recipeId}`}
                      className="font-medium hover:underline truncate text-sm"
                    >
                      {spin.recipe?.title || "Recipe"}
                    </Link>
                    {spin.recipe?.cuisine && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {spin.recipe.cuisine}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                    <Clock className="w-3 h-3" />
                    <span>{formattedDate}</span>
                  </div>
                </div>

                <Link
                  href={`/recipes/${spin.recipeId}`}
                  className="text-muted-foreground hover:text-foreground p-1"
                  title="View recipe"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="sr-only">View</span>
                </Link>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
