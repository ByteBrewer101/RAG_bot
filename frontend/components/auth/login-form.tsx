"use client";

import * as React from "react";
import { ArrowRight, Building2, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "@/components/providers/auth-provider";
import { BlurFade } from "@/components/ui/blur-fade";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api/client";
import { loginSchema, zodFieldErrors, type LoginFormValues } from "@/lib/validations/auth";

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

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <AnimatePresence>
        {errors.form ? (
          <motion.div
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive" role="alert">
              {errors.form}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <BlurFade delay={0.1} duration={0.35} offset={8} blur="8px">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-foreground/90">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={values.email}
              onChange={onChange("email")}
              aria-invalid={Boolean(errors.email)}
              disabled={isSubmitting}
              className="h-10 pl-9 transition-shadow duration-200 focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring),transparent_75%)]"
            />
          </div>
          {errors.email ? <p className="text-xs text-destructive">{errors.email}</p> : null}
        </div>
      </BlurFade>

      <BlurFade delay={0.16} duration={0.35} offset={8} blur="8px">
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-foreground/90">Password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={values.password}
              onChange={onChange("password")}
              aria-invalid={Boolean(errors.password)}
              disabled={isSubmitting}
              className="h-10 pl-9 pr-10 transition-shadow duration-200 focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring),transparent_75%)]"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0.5 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              disabled={isSubmitting}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
          {errors.password ? <p className="text-xs text-destructive">{errors.password}</p> : null}
        </div>
      </BlurFade>

      <BlurFade delay={0.22} duration={0.35} offset={8} blur="8px">
        <div className="space-y-1.5">
          <Label htmlFor="tenant_identifier" className="text-foreground/90">
            Tenant identifier <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <div className="relative">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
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
              className="h-10 pl-9 transition-shadow duration-200 focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring),transparent_75%)]"
            />
          </div>
          {errors.tenant_identifier ? (
            <p className="text-xs text-destructive">{errors.tenant_identifier}</p>
          ) : (
            <p className="text-xs text-muted-foreground">Use your organization subdomain or tenant ID if required.</p>
          )}
        </div>
      </BlurFade>

      <BlurFade delay={0.28} duration={0.35} offset={8} blur="8px">
        <Button type="submit" className="group w-full gap-2 transition-all duration-300 hover:shadow-lg hover:shadow-primary/20" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Logging in...
            </>
          ) : (
            <>
              Log in
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </BlurFade>

    </form>
  );
}
