"use server";

import { getAuthUser } from "@/lib/auth/session";
import { ensureUserProfile } from "@/lib/auth/ensure-profile";
import type { ActionResponse } from "@/lib/types/roulette";

export async function syncUserProfile(): Promise<ActionResponse<void>> {
  const user = await getAuthUser();
  if (!user) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    await ensureUserProfile(user.id, user.email ?? `${user.id}@local`);
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to sync profile",
    };
  }
}
