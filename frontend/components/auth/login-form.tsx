"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Building2, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "framer-motion";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api/client";
import { loginSchema, zodFieldErrors, type LoginFormValues } from "@/lib/validations/auth";

type LoginField = keyof LoginFormValues | "form";

export function LoginForm() {
  const { login } = useAuth();
  const reduce = useReducedMotion();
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
  const iconClass = "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground";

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

      <motion.div className="space-y-2" {...reveal(0.02)}>
        <Label htmlFor="email" className="text-[13px] text-foreground/85">Email</Label>
        <div className="relative">
          <Mail className={iconClass} />
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={values.email}
            onChange={onChange("email")}
            aria-invalid={Boolean(errors.email)}
            disabled={isSubmitting}
            className={fieldClass}
          />
        </div>
        {errors.email ? <p className="text-xs text-destructive">{errors.email}</p> : null}
      </motion.div>

      <motion.div className="space-y-2" {...reveal(0.07)}>
        <Label htmlFor="password" className="text-[13px] text-foreground/85">Password</Label>
        <div className="relative">
          <Lock className={iconClass} />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter password"
            value={values.password}
            onChange={onChange("password")}
            aria-invalid={Boolean(errors.password)}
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
        </div>
        {errors.password ? <p className="text-xs text-destructive">{errors.password}</p> : null}
      </motion.div>

      <motion.div className="space-y-2" {...reveal(0.12)}>
        <Label htmlFor="tenant_identifier" className="text-[13px] text-foreground/85">
          Workspace <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <div className="relative">
          <Building2 className={iconClass} />
          <Input
            id="tenant_identifier"
            name="tenant_identifier"
            type="text"
            autoComplete="organization"
            placeholder="Subdomain or tenant ID"
            value={values.tenant_identifier ?? ""}
            onChange={onChange("tenant_identifier")}
            aria-invalid={Boolean(errors.tenant_identifier)}
            disabled={isSubmitting}
            className={fieldClass}
          />
        </div>
        {errors.tenant_identifier ? <p className="text-xs text-destructive">{errors.tenant_identifier}</p> : null}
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
              Signing in
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </motion.div>

      <motion.p {...reveal(0.22)} className="pt-2 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline">
          Sign up
        </Link>
      </motion.p>
    </form>
  );
}
