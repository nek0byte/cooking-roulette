import Link from "next/link"
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export interface RecipeCardProps {
  id: string
  title: string
  description: string
  cuisine: string
  difficulty: string
  prepTimeMin: number
  cookTimeMin: number
}

export function RecipeCard({
  id,
  title,
  description,
  cuisine,
  difficulty,
  prepTimeMin,
  cookTimeMin,
}: RecipeCardProps) {
  const totalTime = prepTimeMin + cookTimeMin

  return (
    <Link href={`/recipes/${id}`} className="block transition-transform hover:-translate-y-1">
      <Card className="h-full flex flex-col justify-between hover:shadow-md transition-shadow">
        <div>
          <CardHeader className="gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">{cuisine}</Badge>
              <Badge
                variant={
                  difficulty === "easy"
                    ? "default"
                    : difficulty === "medium"
                    ? "secondary"
                    : "destructive"
                }
              >
                {difficulty}
              </Badge>
            </div>
            <CardTitle className="line-clamp-1">{title}</CardTitle>
            <CardDescription className="line-clamp-2">{description}</CardDescription>
          </CardHeader>
        </div>

        <CardFooter className="text-xs text-muted-foreground flex justify-between">
          <span>Prep: {prepTimeMin}m | Cook: {cookTimeMin}m</span>
          <span className="font-medium">{totalTime}m total</span>
        </CardFooter>
      </Card>
    </Link>
  )
}
