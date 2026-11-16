"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AuthHeader, DemoNotice, FormError, PasswordInput } from "@/components/auth/auth-ui";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("Passwords don't match.");
    setLoading(true);
    setError(null);
    const { error } = await getSupabaseBrowser().auth.updateUser({ password });
    setLoading(false);
    if (error) return setError(error.message);
    toast.success("Password updated");
    router.replace("/home");
  };

  return (
    <>
      <AuthHeader eyebrow="Password reset" title="Choose a new password" body="Make it memorable — and strong." />
      <DemoNotice />
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="New password" htmlFor="pw"><PasswordInput id="pw" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Field label="Confirm password" htmlFor="pw2"><PasswordInput id="pw2" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        <FormError message={error} />
        <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!isSupabaseConfigured}>Update password</Button>
      </form>
    </>
  );
}
