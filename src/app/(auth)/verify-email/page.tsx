"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { MailCheck } from "lucide-react";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { AuthHeader, FormError } from "@/components/auth/auth-ui";
import { Button } from "@/components/ui/button";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <Verify />
    </Suspense>
  );
}

function Verify() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const error = params.get("error");
  const [loading, setLoading] = useState(false);

  const resend = async () => {
    if (!isSupabaseConfigured || !email) return;
    setLoading(true);
    const { error } = await getSupabaseBrowser().auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/auth/confirm?next=/onboarding` } });
    setLoading(false);
    if (error) toast.error(error.message);
    else toast.success("Verification email sent again");
  };

  return (
    <>
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-6 grid size-20 place-items-center rounded-full bg-aqua-gradient text-emerald-ink shadow-glow">
        <MailCheck className="size-9" />
      </motion.div>
      <AuthHeader eyebrow="Email verification" title="Check your inbox" body={email ? `We sent a verification link to ${email}. Open it to activate your closet.` : "We sent you a verification link. Open it to activate your closet."} />
      <FormError message={error} />
      <div className="mt-4 flex flex-wrap gap-2">
        {email && <Button variant="outline" onClick={resend} loading={loading}>Resend email</Button>}
        <Button asChild variant="ghost"><Link href="/login">Back to sign in</Link></Button>
      </div>
    </>
  );
}
