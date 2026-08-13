"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useUser() {
    const supabase = createClient();

    return useQuery({
        queryKey: ["auth-user"],
        queryFn: async () => {
            const { data } = await supabase.auth.getUser();
            return data.user;
        },
        staleTime: 5 * 60 * 1000,
    });
}
