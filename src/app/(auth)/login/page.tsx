"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthHeader, DemoNotice, FormError, PasswordInput } from "@/components/auth/auth-ui";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { getSupabaseBrowser, setRememberMe } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return router.push("/home");
    setLoading(true);
    setError(null);
    setRememberMe(remember);
    const { error } = await getSupabaseBrowser().auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      if (/confirm/i.test(error.message)) return router.push(`/verify-email?email=${encodeURIComponent(email)}`);
      return setError(error.message);
    }
    const next = params.get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/home");
    router.refresh();
  };

  return (
    <>
      <AuthHeader eyebrow="Welcome back" title="Sign in" body="Your closet and stylist are waiting." />
      <DemoNotice />
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
        <Field label="Password" htmlFor="password"><PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></Field>
        <div className="flex items-center justify-between text-sm">
          <label className="inline-flex cursor-pointer items-center gap-2 text-ink-soft">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 accent-emerald-deep" /> Remember me
          </label>
          <Link href="/forgot-password" className="font-semibold text-emerald-deep hover:underline">Forgot password?</Link>
        </div>
        <FormError message={error} />
        <Button type="submit" size="lg" className="w-full" loading={loading}>Sign in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">New to RR Closet? <Link href="/signup" className="font-semibold text-emerald-deep hover:underline">Create an account</Link></p>
    </>
  );
}
