"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthHeader, DemoNotice, FormError, PasswordInput } from "@/components/auth/auth-ui";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { SITE_URL, isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const s = strength(password);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return router.push("/onboarding");
    if (password.length < 8) return setError("Use at least 8 characters.");
    setLoading(true);
    setError(null);
    const origin = typeof window !== "undefined" ? window.location.origin : SITE_URL;
    const { data, error } = await getSupabaseBrowser().auth.signUp({
      email,
      password,
      options: { data: { display_name: name.trim() }, emailRedirectTo: `${origin}/auth/confirm?next=/onboarding` },
    });
    setLoading(false);
    if (error) return setError(error.message);
    if (data.session) return router.replace("/onboarding");
    router.push(`/verify-email?email=${encodeURIComponent(email)}`);
  };

  return (
    <>
      <AuthHeader eyebrow="Join RR Closet" title="Create account" body="A private, beautifully organized wardrobe — with a stylist built in." />
      <DemoNotice />
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Name" htmlFor="name"><Input id="name" autoComplete="given-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></Field>
        <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters. Mix letters, numbers and symbols.">
          <PasswordInput id="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          <div className="mt-2 flex gap-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i < s ? (s >= 3 ? "bg-emerald-deep" : "bg-teal") : "bg-ink/10")} />)}
          </div>
        </Field>
        <FormError message={error} />
        <Button type="submit" size="lg" className="w-full" loading={loading}>Create my closet</Button>
        <p className="text-center text-xs text-ink-muted">By continuing you agree to keep looking fabulous.</p>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">Already a member? <Link href="/login" className="font-semibold text-emerald-deep hover:underline">Sign in</Link></p>
    </>
  );
}
