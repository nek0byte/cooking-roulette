"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const CUISINES = [
  "Italian",
  "Mexican",
  "Asian",
  "American",
  "Mediterranean",
  "Japanese",
  "French",
];

const DIFFICULTIES = ["easy", "medium", "hard"];

export function RecipeFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQ = searchParams.get("q") || "";
  const currentCuisine = searchParams.get("cuisine") || "";
  const currentDifficulty = searchParams.get("difficulty") || "";

  const [query, setQuery] = useState(currentQ);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestParams = useRef(searchParams);

  useEffect(() => {
    latestParams.current = searchParams;
  }, [searchParams]);

  useEffect(
    () => () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    },
    [],
  );

  const hasActiveFilters = Boolean(query || currentCuisine || currentDifficulty);

  function cancelSearchTimer() {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
  }

  function commitQuery(value: string) {
    const params = new URLSearchParams(latestParams.current.toString());
    if (value) {
      params.set("q", value);
    } else {
      params.delete("q");
    }

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  function updateFilter(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  function clearAll() {
    cancelSearchTimer();
    setQuery("");
    startTransition(() => {
      router.push(pathname);
    });
  }

  return (
    <div className="space-y-4 mb-8">
      {/* Search Input Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search recipes by title or description..."
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            cancelSearchTimer();
            searchTimer.current = setTimeout(() => {
              commitQuery(val.trim());
            }, 300);
          }}
          className="pl-9 pr-9 h-10 text-sm"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              cancelSearchTimer();
              setQuery("");
              commitQuery("");
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground font-medium mr-1">Cuisine:</span>
        <button
          type="button"
          onClick={() => updateFilter("cuisine", null)}
          className="cursor-pointer"
        >
          <Badge
            variant={!currentCuisine ? "default" : "outline"}
            className="capitalize"
          >
            All
          </Badge>
        </button>
        {CUISINES.map((c) => {
          const isSelected = currentCuisine.toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => updateFilter("cuisine", isSelected ? null : c.toLowerCase())}
              className="cursor-pointer"
            >
              <Badge
                variant={isSelected ? "default" : "outline"}
                className="hover:bg-accent transition-colors capitalize"
              >
                {c}
              </Badge>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground font-medium mr-1">Difficulty:</span>
        <button
          type="button"
          onClick={() => updateFilter("difficulty", null)}
          className="cursor-pointer"
        >
          <Badge
            variant={!currentDifficulty ? "default" : "outline"}
            className="capitalize"
          >
            All
          </Badge>
        </button>
        {DIFFICULTIES.map((d) => {
          const isSelected = currentDifficulty.toLowerCase() === d.toLowerCase();
          return (
            <button
              key={d}
              type="button"
              onClick={() => updateFilter("difficulty", isSelected ? null : d.toLowerCase())}
              className="cursor-pointer"
            >
              <Badge
                variant={isSelected ? "default" : "outline"}
                className="hover:bg-accent transition-colors capitalize"
              >
                {d}
              </Badge>
            </button>
          );
        })}

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAll}
            className="h-6 px-2 text-xs text-destructive hover:bg-destructive/10 ml-auto cursor-pointer"
          >
            Clear filters
          </Button>
        )}
      </div>

      {isPending && (
        <div className="text-[11px] text-muted-foreground animate-pulse">
          Filtering catalog...
        </div>
      )}
    </div>
  );
}
