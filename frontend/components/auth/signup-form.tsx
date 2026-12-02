"use client";

import * as React from "react";
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "@/components/providers/auth-provider";
import { BlurFade } from "@/components/ui/blur-fade";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api/client";
import { signupSchema, zodFieldErrors, type SignupFormValues } from "@/lib/validations/auth";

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
    "h-9 pl-9 text-sm transition-shadow duration-200 focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring),transparent_75%)]";

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <AnimatePresence>
        {errors.form ? (
          <motion.div
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              {errors.form}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <BlurFade delay={0.08} duration={0.32} offset={6} blur="8px">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Organization name" htmlFor="organization_name" error={errors.organization_name}>
            <IconInput icon={Building2}>
              <Input
                id="organization_name"
                name="organization_name"
                placeholder="Acme Inc."
                value={values.organization_name}
                onChange={onChange("organization_name")}
                aria-invalid={Boolean(errors.organization_name)}
                disabled={isSubmitting}
                className={inputClass}
              />
            </IconInput>
          </Field>

          <Field
            label="Subdomain"
            htmlFor="subdomain"
            error={errors.subdomain}
            hint={!errors.subdomain ? "Lowercase letters, numbers, hyphens." : undefined}
            optional
          >
            <IconInput icon={Globe}>
              <Input
                id="subdomain"
                name="subdomain"
                placeholder="acme"
                value={values.subdomain ?? ""}
                onChange={onChange("subdomain")}
                aria-invalid={Boolean(errors.subdomain)}
                disabled={isSubmitting}
                className={inputClass}
              />
            </IconInput>
          </Field>
        </div>
      </BlurFade>

      <BlurFade delay={0.13} duration={0.32} offset={6} blur="8px">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Admin username" htmlFor="admin_username" error={errors.admin_username}>
            <IconInput icon={User}>
              <Input
                id="admin_username"
                name="admin_username"
                autoComplete="username"
                placeholder="admin"
                value={values.admin_username}
                onChange={onChange("admin_username")}
                aria-invalid={Boolean(errors.admin_username)}
                disabled={isSubmitting}
                className={inputClass}
              />
            </IconInput>
          </Field>

          <Field label="Admin email" htmlFor="admin_email" error={errors.admin_email}>
            <IconInput icon={Mail}>
              <Input
                id="admin_email"
                name="admin_email"
                type="email"
                autoComplete="email"
                placeholder="admin@example.com"
                value={values.admin_email}
                onChange={onChange("admin_email")}
                aria-invalid={Boolean(errors.admin_email)}
                disabled={isSubmitting}
                className={inputClass}
              />
            </IconInput>
          </Field>
        </div>
      </BlurFade>

      <BlurFade delay={0.18} duration={0.32} offset={6} blur="8px">
        <Field label="Admin password" htmlFor="admin_password" error={errors.admin_password}>
          <IconInput icon={Lock}>
            <Input
              id="admin_password"
              name="admin_password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={values.admin_password}
              onChange={onChange("admin_password")}
              aria-invalid={Boolean(errors.admin_password)}
              disabled={isSubmitting}
              className={`${inputClass} pr-10`}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0.5 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              disabled={isSubmitting}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </Button>
          </IconInput>
        </Field>
      </BlurFade>


      <BlurFade delay={0.28} duration={0.32} offset={6} blur="8px">
        <Button type="submit" className="group w-full gap-2 transition-all duration-300 hover:shadow-lg hover:shadow-primary/20" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating organization...
            </>
          ) : (
            <>
              Create organization
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </BlurFade>

    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  optional,
  compact,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <Label htmlFor={htmlFor} className="text-xs font-medium text-foreground/90 sm:text-[13px]">
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
      </Label>
      {children}
      {error ? <p className="text-[11px] leading-tight text-destructive">{error}</p> : hint ? <p className="text-[11px] leading-tight text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function IconInput({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      {children}
    </div>
  );
}
