"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { motion, useAnimation } from "framer-motion";
import { Dices, Sparkles, AlertCircle, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { spinPool } from "@/actions/roulette";
import {
  computeWheelSlices,
  calculateTargetRotation,
  playTickSound,
  type WheelSlice,
} from "@/lib/roulette/wheel-math";
import type { SpinResult } from "@/lib/types/roulette";
import type { PoolRecipeItem } from "./pool-manager";

interface SpinWheelProps {
  poolId: string | null;
  poolName?: string;
  recipes: PoolRecipeItem[];
  onSpinCompleted: (result: SpinResult) => void;
  disabled?: boolean;
}

export function SpinWheel({
  poolId,
  poolName,
  recipes,
  onSpinCompleted,
  disabled = false,
}: SpinWheelProps) {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [highlightedWinner, setHighlightedWinner] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const controls = useAnimation();

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const slices = useMemo(() => {
    return computeWheelSlices(recipes);
  }, [recipes]);

  const canSpin = poolId && recipes.length > 0 && !isSpinning && !disabled;

  function initAudio() {
    if (!audioCtxRef.current && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
  }

  async function handleSpin() {
    if (!poolId || !canSpin || slices.length === 0) return;

    initAudio();
    setIsSpinning(true);
    setHighlightedWinner(null);

    // Check reduced motion preference
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    try {
      const res = await spinPool({ poolId });
      if (!res.success) {
        setIsSpinning(false);
        toast.error(res.error || "Failed to spin pool");
        return;
      }

      const winnerId = res.data.recipeId;
      const targetRot = calculateTargetRotation(slices, winnerId, rotation);

      if (prefersReducedMotion) {
        // Skip physics animation if reduced motion preferred
        setRotation(targetRot);
        setIsSpinning(false);
        setHighlightedWinner(res.data.recipeTitle || "Selected recipe");
        toast.success(`Chosen: ${res.data.recipeTitle || "Recipe selected!"}`);
        onSpinCompleted(res.data);
        return;
      }

      // Audio tick interval simulation
      let tickCount = 0;
      const tickInterval = setInterval(() => {
        if (!isMuted) {
          playTickSound(audioCtxRef.current);
        }
        tickCount++;
        if (tickCount > 35) {
          clearInterval(tickInterval);
        }
      }, 70);

      await controls.start({
        rotate: targetRot,
        transition: {
          duration: 3.2,
          ease: [0.15, 0.9, 0.2, 1], // Cubic-bezier deceleration curve
        },
      });

      clearInterval(tickInterval);
      setRotation(targetRot);
      setIsSpinning(false);
      setHighlightedWinner(res.data.recipeTitle || "Selected recipe");
      toast.success(`Chosen: ${res.data.recipeTitle || "Recipe selected!"}`);
      onSpinCompleted(res.data);
    } catch {
      setIsSpinning(false);
      toast.error("Unexpected error spinning roulette");
    }
  }

  // Helper to render SVG pie slice paths
  function renderSlicePath(slice: WheelSlice, cx: number, cy: number, r: number) {
    const sweep = slice.endAngle - slice.startAngle;
    if (sweep >= 359.99) {
      return (
        <circle
          key={slice.recipeId}
          cx={cx}
          cy={cy}
          r={r}
          fill={slice.color}
        />
      );
    }

    const rad1 = (slice.startAngle * Math.PI) / 180;
    const rad2 = (slice.endAngle * Math.PI) / 180;
    const x1 = cx + r * Math.cos(rad1);
    const y1 = cy + r * Math.sin(rad1);
    const x2 = cx + r * Math.cos(rad2);
    const y2 = cy + r * Math.sin(rad2);
    const largeArc = sweep > 180 ? 1 : 0;

    const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    return (
      <path
        key={slice.recipeId}
        d={pathData}
        fill={slice.color}
        stroke="hsl(var(--background))"
        strokeWidth="2"
      />
    );
  }

  const cx = 150;
  const cy = 150;
  const r = 135;

  return (
    <Card className="overflow-hidden border-2 border-primary/20 bg-linear-to-b from-card to-muted/30 shadow-sm relative">
      {/* Mute button */}
      <button
        type="button"
        aria-label={isMuted ? "Unmute wheel sound" : "Mute wheel sound"}
        onClick={() => setIsMuted(!isMuted)}
        className="absolute top-4 right-4 z-20 p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
      >
        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>

      <CardContent className="p-6 flex flex-col items-center justify-center text-center gap-6">
        {/* Roulette SVG Wheel */}
        <div
          className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center"
          aria-busy={isSpinning}
          aria-live="polite"
        >
          {/* Top Indicator Triangle Pointer */}
          <div className="absolute -top-3 z-30 flex flex-col items-center">
            <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-primary drop-shadow-md" />
          </div>

          {recipes.length === 0 ? (
            <div className="w-full h-full rounded-full border-4 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center p-4 text-xs text-muted-foreground gap-1.5">
              <AlertCircle className="w-7 h-7 text-muted-foreground/50" />
              <span>Add recipes to this pool to enable the wheel</span>
            </div>
          ) : (
            <div className="relative w-full h-full drop-shadow-xl">
              <motion.div
                animate={controls}
                className="w-full h-full"
                style={{ transformOrigin: "50% 50%" }}
              >
                <svg
                  viewBox="0 0 300 300"
                  className="w-full h-full select-none"
                  aria-hidden="true"
                >
                  <circle cx={cx} cy={cy} r={r + 4} fill="hsl(var(--muted))" />
                  {slices.map((slice) => renderSlicePath(slice, cx, cy, r))}
                  <circle cx={cx} cy={cy} r={28} fill="hsl(var(--background))" stroke="hsl(var(--primary))" strokeWidth="3" />
                </svg>
              </motion.div>
              {/* Center decorative hub */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-full bg-background border-2 border-primary/40 shadow-inner flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-primary" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Selected Announcement */}
        {highlightedWinner && (
          <div className="text-sm font-semibold text-primary animate-in fade-in zoom-in-95 duration-200">
            Selected: {highlightedWinner}
          </div>
        )}

        {/* Spin Trigger Button */}
        <div className="flex flex-col items-center gap-2">
          <motion.div
            whileHover={canSpin ? { scale: 1.03 } : {}}
            whileTap={canSpin ? { scale: 0.97 } : {}}
          >
            <Button
              size="lg"
              disabled={!canSpin}
              onClick={handleSpin}
              className="h-14 px-8 text-base font-semibold shadow-lg gap-2.5 rounded-full cursor-pointer"
            >
              <Dices
                className={`w-6 h-6 ${isSpinning ? "animate-spin" : ""}`}
              />
              {isSpinning ? "Spinning..." : "Spin the Wheel!"}
            </Button>
          </motion.div>
          <p className="text-[11px] text-muted-foreground">
            {recipes.length > 0
              ? `Weighted odds across ${recipes.length} candidates in ${poolName || "active pool"}`
              : "No candidates in active pool"}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
