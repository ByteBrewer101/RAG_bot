"use client";

import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";

export function ForgotPasswordForm() {
  return (
    <div className="w-full">
      <div className="mb-6 text-center">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          <Clock className="h-3.5 w-3.5" />
          Coming soon
        </p>
        <h1 className="font-[family-name:var(--font-caveat)] text-5xl leading-[0.95] tracking-tight text-foreground sm:text-[3.5rem]">
          <span className="block">Forgot</span>
          <span className="block">Password?</span>
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Password reset isn&apos;t available yet. We&apos;re working on it �?" check back soon.
        </p>
      </div>

      <div className="rounded-[12px] border border-border/70 bg-card/60 px-4 py-4 text-sm text-muted-foreground">
        If you need help accessing your account now, please contact your workspace administrator.
      </div>

      <p className="mt-6 text-[14px] text-muted-foreground">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to log in
        </Link>
      </p>
    </div>
  );
}
