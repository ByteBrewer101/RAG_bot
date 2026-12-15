"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<"idle" | "submitting" | "submitted">("idle");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setError("Email is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }

    // No backend reset endpoint is wired up yet; show a clear, friendly status.
    setStatus("submitting");
    await new Promise((resolve) => setTimeout(resolve, 450));
    setStatus("submitted");
  };

  const inputClass =
    "h-12 w-full rounded-[8px] border border-border/80 bg-card px-4 text-[15px] text-foreground outline-none transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground/70 focus:border-primary/60 focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="w-full">
      <div className="mb-6 text-center">
        <h1 className="font-[family-name:var(--font-caveat)] text-5xl leading-[0.95] tracking-tight text-foreground sm:text-[3.5rem]">
          <span className="block">Forgot</span>
          <span className="block">Password?</span>
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Enter your email and we&apos;ll help you get back into your workspace.
        </p>
      </div>

      {status === "submitted" ? (
        <div className="space-y-5">
          <div className="rounded-[12px] border border-primary/20 bg-primary/8 px-4 py-4 text-sm text-foreground">
            <div className="flex items-start gap-3">
              <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="font-medium text-foreground">Reset request received</p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  Password reset isn&apos;t available in this environment yet. If you need access, please contact your
                  workspace administrator.
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error ? (
            <div
              className="rounded-[10px] border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              role="alert"
            >
              {error}
            </div>
          ) : null}

          <div>
            <label htmlFor="reset-email" className="mb-2 block text-[13px] font-medium text-foreground/85">
              Email
            </label>
            <input
              id="reset-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="stanley@gmail.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "reset-email-error" : undefined}
              disabled={status === "submitting"}
              className={cn(inputClass, error && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
            />
            {error ? (
              <p id="reset-email-error" className="mt-1.5 text-xs text-destructive">
                {error}
              </p>
            ) : null}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={status === "submitting"}
              className="inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-primary px-8 text-[15px] font-semibold text-primary-foreground shadow-[0_8px_20px_-10px_color-mix(in_oklab,var(--primary),transparent_35%)] transition-all hover:brightness-105 hover:shadow-[0_12px_28px_-10px_color-mix(in_oklab,var(--primary),transparent_30%)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {status === "submitting" ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send reset link"
              )}
            </button>
          </div>

          <p className="pt-2 text-[14px] text-muted-foreground">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to log in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
