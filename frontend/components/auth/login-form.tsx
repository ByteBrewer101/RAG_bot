"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getApiErrorMessage } from "@/lib/api/client";
import { loginSchema, zodFieldErrors, type LoginFormValues } from "@/lib/validations/auth";
import { cn } from "@/lib/utils";

type LoginField = keyof LoginFormValues | "form";

export function LoginForm() {
  const { login } = useAuth();
  const [values, setValues] = React.useState<LoginFormValues>({
    email: "",
    password: "",
    tenant_identifier: "",
  });
  const [errors, setErrors] = React.useState<Partial<Record<LoginField, string>>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const onChange = (field: keyof LoginFormValues) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors<LoginField>(parsed.error));
      return;
    }

    setIsSubmitting(true);
    try {
      await login({
        email: parsed.data.email,
        password: parsed.data.password,
        tenant_identifier: parsed.data.tenant_identifier || undefined,
      });
      // GuestGuard handles redirect after authentication state updates.
    } catch (error) {
      setErrors({ form: getApiErrorMessage(error, "Unable to log in. Please check your credentials.") });
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "h-12 w-full rounded-[8px] border border-border/80 bg-card px-4 text-[15px] text-foreground outline-none transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground/70 focus:border-primary/60 focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60";
  const labelClass = "mb-2 block text-[13px] font-medium text-foreground/85";

  return (
    <div className="w-full">
      <div className="mb-6 text-center">
        <h1 className="font-[family-name:var(--font-caveat)] text-5xl leading-[0.95] tracking-tight text-foreground sm:text-[3.5rem]">
          <span className="block">Holla,</span>
          <span className="block">Welcome Back</span>
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground">
          Log in to continue to your workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errors.form ? (
          <div
            className="rounded-[10px] border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            role="alert"
          >
            {errors.form}
          </div>
        ) : null}

        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="stanley@gmail.com"
            value={values.email}
            onChange={onChange("email")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            disabled={isSubmitting}
            className={cn(inputClass, errors.email && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
          />
          {errors.email ? (
            <p id="email-error" className="mt-1.5 text-xs text-destructive">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="•••••••••••"
              value={values.password}
              onChange={onChange("password")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              disabled={isSubmitting}
              className={cn(inputClass, "pr-12", errors.password && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              disabled={isSubmitting}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password ? (
            <p id="password-error" className="mt-1.5 text-xs text-destructive">
              {errors.password}
            </p>
          ) : null}
        </div>

        {/* Workspace / tenant (kept for multi-tenant login) */}
        <div>
          <label htmlFor="tenant_identifier" className={labelClass}>
            Workspace <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id="tenant_identifier"
            name="tenant_identifier"
            type="text"
            autoComplete="organization"
            placeholder="Subdomain or tenant ID"
            value={values.tenant_identifier ?? ""}
            onChange={onChange("tenant_identifier")}
            aria-invalid={Boolean(errors.tenant_identifier)}
            aria-describedby={errors.tenant_identifier ? "tenant-error" : undefined}
            disabled={isSubmitting}
            className={cn(inputClass, errors.tenant_identifier && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
          />
          {errors.tenant_identifier ? (
            <p id="tenant-error" className="mt-1.5 text-xs text-destructive">
              {errors.tenant_identifier}
            </p>
          ) : null}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-primary px-8 text-[15px] font-semibold text-primary-foreground shadow-[0_8px_20px_-10px_color-mix(in_oklab,var(--primary),transparent_35%)] transition-all hover:brightness-105 hover:shadow-[0_12px_28px_-10px_color-mix(in_oklab,var(--primary),transparent_30%)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Logging in
              </>
            ) : (
              "Log in"
            )}
          </button>
        </div>

        <div className="flex flex-col items-start gap-2 pt-2 text-[14px] sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p className="text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
            >
              Sign up
            </Link>
          </p>
          <Link
            href="/forgot-password"
            className="shrink-0 font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
          >
            Forgot Password?
          </Link>
        </div>
      </form>
    </div>
  );
}
