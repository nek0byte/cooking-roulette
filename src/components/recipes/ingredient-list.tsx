import { Badge } from "@/components/ui/badge"
import { scaleQuantity } from "@/lib/recipes/quantity-parser"

export interface RecipeIngredientItem {
  id: string
  quantity: string | null
  optional: boolean
  ingredient: {
    id: string
    name: string
  }
}

export interface IngredientListProps {
  ingredients: RecipeIngredientItem[]
  servingsRatio?: number
}

export function IngredientList({
  ingredients,
  servingsRatio = 1,
}: IngredientListProps) {
  if (!ingredients || ingredients.length === 0) {
    return <p className="text-sm text-muted-foreground">No ingredients listed.</p>
  }

  return (
    <ul className="divide-y divide-border border rounded-lg overflow-hidden bg-card">
      {ingredients.map((item) => {
        const displayQuantity = item.quantity
          ? scaleQuantity(item.quantity, servingsRatio)
          : null

        return (
          <li
            key={item.id}
            className="flex items-center justify-between px-4 py-3 text-sm"
          >
            <div className="flex items-center gap-2">
              <span className="font-medium text-foreground capitalize">
                {item.ingredient.name}
              </span>
              {item.optional && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                  Optional
                </Badge>
              )}
            </div>
            {displayQuantity && (
              <span className="text-muted-foreground">{displayQuantity}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
