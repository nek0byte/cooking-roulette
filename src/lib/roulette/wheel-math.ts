export interface WheelSlice {
  recipeId: string;
  title: string;
  weight: number;
  startAngle: number;
  endAngle: number;
  color: string;
  percentage: number;
}

export const WHEEL_PALETTE = [
  "#f97316", // Orange 500
  "#eab308", // Yellow 500
  "#10b981", // Emerald 500
  "#06b6d4", // Cyan 500
  "#8b5cf6", // Violet 500
  "#ec4899", // Pink 500
  "#ef4444", // Red 500
  "#3b82f6", // Blue 500
];

/**
 * Computes radial slice geometry for weighted items.
 */
export function computeWheelSlices(
  recipes: Array<{ recipeId: string; weight: number; recipe?: { title: string } | null; title?: string }>
): WheelSlice[] {
  if (!recipes || recipes.length === 0) return [];

  const total = recipes.reduce((sum, r) => sum + Math.max(1, Math.floor(r.weight || 1)), 0);
  if (total <= 0) return [];

  let currentAngle = 0;
  return recipes.map((item, idx) => {
    const weight = Math.max(1, Math.floor(item.weight || 1));
    const sweep = (weight / total) * 360;
    const title = item.recipe?.title || item.title || `Recipe ${idx + 1}`;
    const slice: WheelSlice = {
      recipeId: item.recipeId,
      title,
      weight,
      startAngle: currentAngle,
      endAngle: currentAngle + sweep,
      color: WHEEL_PALETTE[idx % WHEEL_PALETTE.length],
      percentage: Math.round((weight / total) * 100),
    };
    currentAngle += sweep;
    return slice;
  });
}

/**
 * Calculates total rotation required so the winning slice lands at the top pointer (270 deg).
 */
export function calculateTargetRotation(
  slices: WheelSlice[],
  winnerId: string,
  currentRotation = 0
): number {
  if (!slices || slices.length === 0) return currentRotation + 1800;

  const slice = slices.find((s) => s.recipeId === winnerId) || slices[0];
  const sliceMid = (slice.startAngle + slice.endAngle) / 2;
  // Pointer is at 270 degrees (12 o'clock in standard SVG polar coordinates)
  const targetOffset = (360 - sliceMid + 270) % 360;
  const baseSpins = 360 * 5; // 5 full revolutions for visual momentum
  const normalizedCurrent = ((currentRotation % 360) + 360) % 360;
  const delta = ((targetOffset - normalizedCurrent + 360) % 360);

  return currentRotation + baseSpins + delta;
}

/**
 * Native Web Audio API synthesizer for wheel boundary clicks.
 * Zero external audio file download required.
 */
export function playTickSound(audioCtx: AudioContext | null) {
  if (!audioCtx || audioCtx.state === "suspended") return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(440, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.02);
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.02);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.02);
  } catch {
    // Ignore audio permission or playback errors
  }
}
