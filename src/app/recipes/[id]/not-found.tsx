import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function RecipeNotFound() {
  return (
    <div className="container max-w-2xl mx-auto px-4 py-24 text-center">
      <div className="border border-dashed rounded-xl p-12 bg-card">
        <h2 className="text-2xl font-bold tracking-tight mb-2">Recipe Not Found</h2>
        <p className="text-sm text-muted-foreground mb-6">
          The recipe you are looking for does not exist or has not been published yet.
        </p>
        <Button render={<Link href="/recipes" />}>
          Back to Recipes
        </Button>
      </div>
    </div>
  )
}
