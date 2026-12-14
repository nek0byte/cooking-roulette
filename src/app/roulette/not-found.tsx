import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function RouletteNotFound() {
  return (
    <div className="container max-w-2xl mx-auto px-4 py-16 text-center">
      <h2 className="text-2xl font-bold tracking-tight mb-2">
        Roulette Pool Not Found
      </h2>
      <p className="text-muted-foreground mb-6 text-sm">
        The roulette pool or resource you are looking for does not exist or has
        been deleted.
      </p>
      <Button render={<Link href="/roulette" />}>
        Back to Roulette
      </Button>
    </div>
  );
}
