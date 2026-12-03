"use client";

import * as React from "react";
import Link from "next/link";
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
import { useReducedMotion } from "framer-motion";
import { useAuth } from "@/components/providers/auth-provider";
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
  const reduce = useReducedMotion();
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

  const reveal = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1], delay },
        };

  const fieldClass =
    "h-11 rounded-xl border-border/70 bg-background/40 pl-10 transition-[border-color,box-shadow,background-color] duration-200 focus-visible:bg-background/70 focus-visible:shadow-[0_0_0_4px_color-mix(in_oklab,var(--ring),transparent_82%)]";

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <AnimatePresence initial={false}>
        {errors.form ? (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive" role="alert">
              {errors.form}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.div className="grid gap-4 sm:grid-cols-2" {...reveal(0.02)}>
        <Field label="Organization" htmlFor="organization_name" error={errors.organization_name}>
          <IconInput icon={Building2}>
            <Input
              id="organization_name"
              name="organization_name"
              placeholder="Acme Inc."
              value={values.organization_name}
              onChange={onChange("organization_name")}
              aria-invalid={Boolean(errors.organization_name)}
              disabled={isSubmitting}
              className={fieldClass}
            />
          </IconInput>
        </Field>

        <Field label="Subdomain" htmlFor="subdomain" error={errors.subdomain} optional>
          <IconInput icon={Globe}>
            <Input
              id="subdomain"
              name="subdomain"
              placeholder="acme"
              value={values.subdomain ?? ""}
              onChange={onChange("subdomain")}
              aria-invalid={Boolean(errors.subdomain)}
              disabled={isSubmitting}
              className={fieldClass}
            />
          </IconInput>
        </Field>
      </motion.div>

      <motion.div className="grid gap-4 sm:grid-cols-2" {...reveal(0.07)}>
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
              className={fieldClass}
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
              placeholder="admin@company.com"
              value={values.admin_email}
              onChange={onChange("admin_email")}
              aria-invalid={Boolean(errors.admin_email)}
              disabled={isSubmitting}
              className={fieldClass}
            />
          </IconInput>
        </Field>
      </motion.div>

      <motion.div {...reveal(0.12)}>
        <Field label="Password" htmlFor="admin_password" error={errors.admin_password}>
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
              className={`${fieldClass} pr-11`}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              disabled={isSubmitting}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </IconInput>
        </Field>
      </motion.div>

      <motion.div {...reveal(0.17)} className="pt-1">
        <Button
          type="submit"
          className="group h-11 w-full rounded-xl gap-2 text-[15px] transition-all duration-300 hover:shadow-[0_12px_30px_-12px_color-mix(in_oklab,var(--primary),transparent_35%)]"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating workspace
            </>
          ) : (
            <>
              Create organization
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </motion.div>

      <motion.p {...reveal(0.22)} className="pt-2 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline">
          Log in
        </Link>
      </motion.p>
    </form>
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
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="text-[13px] text-foreground/85">
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
      </Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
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
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      {children}
    </div>
  );
}
