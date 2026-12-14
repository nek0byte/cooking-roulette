import { createBrowserClient } from "@supabase/ssr"

// ponytail: fallback dummy credentials prevent static build prerender crash; add strict validation when live Supabase env is configured.
export function createClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
    const key =
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        "placeholder-anon-key";
    return createBrowserClient(url, key);
}
