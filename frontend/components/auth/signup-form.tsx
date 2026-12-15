"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getApiErrorMessage } from "@/lib/api/client";
import { signupSchema, zodFieldErrors, type SignupFormValues } from "@/lib/validations/auth";
import { cn } from "@/lib/utils";

type SignupField = keyof SignupFormValues | "form";

const initialValues: SignupFormValues = {
  organization_name: "",
  subdomain: "",
  admin_email: "",
  admin_username: "",
  admin_password: "",
};

export function SignupForm() {
  const { signup } = useAuth();
  const [values, setValues] = React.useState<SignupFormValues>(initialValues);
  const [errors, setErrors] = React.useState<Partial<Record<SignupField, string>>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const onChange = (field: keyof SignupFormValues) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

    const parsed = signupSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors<SignupField>(parsed.error));
      return;
    }

    setIsSubmitting(true);
    try {
      await signup({
        organization_name: parsed.data.organization_name,
        subdomain: parsed.data.subdomain,
        admin_email: parsed.data.admin_email,
        admin_username: parsed.data.admin_username,
        admin_password: parsed.data.admin_password,
      });
      // GuestGuard handles redirect after authentication state updates.
    } catch (error) {
      setErrors({ form: getApiErrorMessage(error, "Unable to create your organization. Please try again.") });
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "h-12 w-full rounded-[8px] border border-border/80 bg-card px-4 text-[15px] text-foreground outline-none transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground/70 focus:border-primary/60 focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="w-full">
      <div className="mb-6 text-center">
        <h1 className="font-[family-name:var(--font-caveat)] text-5xl leading-[0.95] tracking-tight text-foreground sm:text-[3.5rem]">
          <span className="block">Create your</span>
          <span className="block">Workspace</span>
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground">
          Set up your organization and admin account to get started.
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

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Organization name" htmlFor="organization_name" error={errors.organization_name}>
            <input
              id="organization_name"
              name="organization_name"
              placeholder="Acme Inc."
              value={values.organization_name}
              onChange={onChange("organization_name")}
              aria-invalid={Boolean(errors.organization_name)}
              aria-describedby={errors.organization_name ? "organization_name-error" : undefined}
              disabled={isSubmitting}
              className={cn(inputClass, errors.organization_name && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
            />
          </Field>

          <Field label="Subdomain" htmlFor="subdomain" error={errors.subdomain} optional>
            <input
              id="subdomain"
              name="subdomain"
              placeholder="acme"
              value={values.subdomain ?? ""}
              onChange={onChange("subdomain")}
              aria-invalid={Boolean(errors.subdomain)}
              aria-describedby={errors.subdomain ? "subdomain-error" : undefined}
              disabled={isSubmitting}
              className={cn(inputClass, errors.subdomain && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Admin username" htmlFor="admin_username" error={errors.admin_username}>
            <input
              id="admin_username"
              name="admin_username"
              autoComplete="username"
              placeholder="admin"
              value={values.admin_username}
              onChange={onChange("admin_username")}
              aria-invalid={Boolean(errors.admin_username)}
              aria-describedby={errors.admin_username ? "admin_username-error" : undefined}
              disabled={isSubmitting}
              className={cn(inputClass, errors.admin_username && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
            />
          </Field>

          <Field label="Admin email" htmlFor="admin_email" error={errors.admin_email}>
            <input
              id="admin_email"
              name="admin_email"
              type="email"
              autoComplete="email"
              placeholder="admin@company.com"
              value={values.admin_email}
              onChange={onChange("admin_email")}
              aria-invalid={Boolean(errors.admin_email)}
              aria-describedby={errors.admin_email ? "admin_email-error" : undefined}
              disabled={isSubmitting}
              className={cn(inputClass, errors.admin_email && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
            />
          </Field>
        </div>

        <Field label="Password" htmlFor="admin_password" error={errors.admin_password}>
          <div className="relative">
            <input
              id="admin_password"
              name="admin_password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={values.admin_password}
              onChange={onChange("admin_password")}
              aria-invalid={Boolean(errors.admin_password)}
              aria-describedby={errors.admin_password ? "admin_password-error" : undefined}
              disabled={isSubmitting}
              className={cn(inputClass, "pr-12", errors.admin_password && "border-destructive/50 focus:border-destructive/60 focus:ring-destructive/10")}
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
        </Field>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-primary px-8 text-[15px] font-semibold text-primary-foreground shadow-[0_8px_20px_-10px_color-mix(in_oklab,var(--primary),transparent_35%)] transition-all hover:brightness-105 hover:shadow-[0_12px_28px_-10px_color-mix(in_oklab,var(--primary),transparent_30%)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating workspace
              </>
            ) : (
              "Create organization"
            )}
          </button>
        </div>

        <p className="pt-2 text-center text-[14px] text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
          >
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  optional,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[13px] font-medium text-foreground/85">
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
