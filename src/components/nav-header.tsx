"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Bookmark, ChefHat, Dices, Moon, Sun } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useUser } from "@/lib/hooks/use-user";
import { createClient } from "@/lib/supabase/client";

export function NavHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { data: user } = useUser();
  const supabase = createClient();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    await queryClient.invalidateQueries({ queryKey: ["auth-user"] });
    router.refresh();
    toast.success("Signed out");
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="container max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-base hover:opacity-90 transition-opacity"
          >
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
              <ChefHat className="w-4 h-4" />
            </div>
            <span className="hidden sm:inline-block">Cooking Roulette</span>
          </Link>

          <nav className="flex items-center gap-1 text-sm font-medium">
            <Link
              href="/recipes"
              className={`px-3 py-1.5 rounded-md transition-colors ${
                pathname.startsWith("/recipes")
                  ? "bg-accent text-accent-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              Catalog
            </Link>
            <Link
              href="/roulette"
              className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors ${
                pathname.startsWith("/roulette")
                  ? "bg-accent text-accent-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <Dices className="w-3.5 h-3.5" />
              Roulette
            </Link>
            <Link
              href="/collections"
              className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors ${
                pathname.startsWith("/collections")
                  ? "bg-accent text-accent-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Collections
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Toggle theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="text-muted-foreground hover:text-foreground"
          >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>

          {user ? (
            <>
              <span className="hidden sm:inline-block text-sm text-muted-foreground max-w-[12rem] truncate">
                {user.email}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-8"
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </>
          ) : (
            <Button
              render={<Link href="/login" />}
              variant="outline"
              size="sm"
              className="text-xs h-8"
            >
              Sign In
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
