"use client"

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { syncUserProfile } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignupPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const supabase = createClient();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setConfirmationMessage(null);

        const { data, error } = await supabase.auth.signUp({ email, password });

        if (error) {
            setError(error.message);
            setLoading(false);
            return;
        }

        if (data.session) {
            await syncUserProfile();
            await queryClient.invalidateQueries({ queryKey: ["auth-user"] });
            router.push("/recipes");
            router.refresh();
            return;
        }

        setConfirmationMessage("Please check your email to confirm your account.");
        setLoading(false);
    }

    return (
        <div className="mx-auto max-w-sm py-16">
            <h1 className="mb-6 text-2xl font-semibold">Sign up</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div>
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                {confirmationMessage && <p className="text-sm text-muted-foreground">{confirmationMessage}</p>}
                <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Signing up..." : "Sign up"}
                </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link href="/login" className="underline hover:text-foreground">
                    Log in
                </Link>
            </p>
        </div>
    );
}

