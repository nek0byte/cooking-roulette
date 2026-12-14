"use client"

import { useState, type ReactNode } from "react"
import { Minus, Plus, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  IngredientList,
  type RecipeIngredientItem,
} from "@/components/recipes/ingredient-list"
import { scaleCalories } from "@/lib/recipes/quantity-parser"

interface ServingsScalerProps {
  baseServings: number
  prepTimeMin: number
  cookTimeMin: number
  calories: number | null
  ingredients: RecipeIngredientItem[]
  instructionsSlot: ReactNode
}

const MIN_SERVINGS = 1
const MAX_SERVINGS = 20

export function ServingsScaler({
  baseServings,
  prepTimeMin,
  cookTimeMin,
  calories,
  ingredients,
  instructionsSlot,
}: ServingsScalerProps) {
  const safeBase = Math.max(MIN_SERVINGS, baseServings || 1)
  const [servings, setServings] = useState(safeBase)

  const ratio = servings / safeBase
  const scaledCalories = scaleCalories(calories, ratio)
  const isScaled = servings !== safeBase

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-muted/40 border text-center mb-8">
        <div>
          <div className="text-xs text-muted-foreground uppercase font-semibold">
            Prep Time
          </div>
          <div className="text-lg font-bold">{prepTimeMin} min</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground uppercase font-semibold">
            Cook Time
          </div>
          <div className="text-lg font-bold">{cookTimeMin} min</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground uppercase font-semibold">
            Servings
          </div>
          <div className="flex items-center justify-center gap-2 mt-0.5">
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              aria-label="Decrease servings"
              disabled={servings <= MIN_SERVINGS}
              onClick={() => setServings((s) => Math.max(MIN_SERVINGS, s - 1))}
            >
              <Minus className="w-3 h-3" />
            </Button>
            <span className="text-lg font-bold min-w-[2ch] tabular-nums">
              {servings}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              aria-label="Increase servings"
              disabled={servings >= MAX_SERVINGS}
              onClick={() => setServings((s) => Math.min(MAX_SERVINGS, s + 1))}
            >
              <Plus className="w-3 h-3" />
            </Button>
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground uppercase font-semibold">
            Calories {isScaled ? "(Total)" : ""}
          </div>
          <div className="text-lg font-bold tabular-nums">
            {scaledCalories != null ? `${scaledCalories} kcal` : "—"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <section className="md:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Ingredients</h2>
            {isScaled && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setServings(safeBase)}
                className="text-xs text-muted-foreground gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset ({safeBase})
              </Button>
            )}
          </div>
          <IngredientList ingredients={ingredients} servingsRatio={ratio} />
        </section>

        <section className="md:col-span-2">{instructionsSlot}</section>
      </div>
    </>
  )
}
