"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function AuthHeader({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-5xl font-semibold leading-tight">{title}</h1>
      {body && <p className="mt-2 text-ink-muted">{body}</p>}
    </motion.div>
  );
}

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-12" />
      <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function DemoNotice() {
  if (isSupabaseConfigured) return null;
  return (
    <div className="glass mb-6 rounded-3xl p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-emerald-deep" /> Demo Mode</p>
      <p className="mt-1 text-ink-muted">Supabase isn&apos;t configured, so accounts are disabled and your closet is stored privately on this device.</p>
      <Button asChild size="sm" className="mt-3"><Link href="/home">Continue in Demo Mode</Link></Button>
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <p role="alert" className="rounded-2xl bg-[#B42335]/10 px-4 py-3 text-sm font-medium text-[#8F1B2A]">{message}</p>;
}
