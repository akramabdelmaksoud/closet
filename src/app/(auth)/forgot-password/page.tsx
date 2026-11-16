"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthHeader, DemoNotice, FormError } from "@/components/auth/auth-ui";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;
    setLoading(true);
    setError(null);
    const { error } = await getSupabaseBrowser().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password` });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  };

  return (
    <>
      <AuthHeader eyebrow="Password reset" title="Forgot password?" body={sent ? `If an account exists for ${email}, a reset link is on its way.` : "Enter your email and we'll send a secure reset link."} />
      <DemoNotice />
      {!sent && (
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
          <FormError message={error} />
          <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!isSupabaseConfigured}>Send reset link</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-ink-muted"><Link href="/login" className="font-semibold text-emerald-deep hover:underline">Back to sign in</Link></p>
    </>
  );
}
