import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <section className="flex flex-col items-center gap-8 text-center px-4">
        <h1 className="text-5xl font-bold tracking-tight">
          Cooking Roulette
        </h1>
        <p className="max-w-md text-lg text-muted-foreground">
          Can&apos;t decide what to cook? Spin the wheel and let fate choose your
          next meal.
        </p>
        <div className="flex gap-4">
          <Link
            href="/roulette"
            className="inline-flex h-11 items-center justify-center rounded-full bg-foreground px-8 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
          >
            Get Started
          </Link>
          <Link
            href="/recipes"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border px-8 text-sm font-medium transition-colors hover:bg-muted"
          >
            Browse Recipes
          </Link>
        </div>
      </section>
    </div>
  );
}
