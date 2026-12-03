import { Suspense } from "react";
import { GuestGuard } from "@/components/auth/guest-guard";
import { LoginForm } from "@/components/auth/login-form";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Skeleton } from "@/components/ui/skeleton";

function LoginFormFallback() {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Skeleton className="h-4 w-14" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <Skeleton className="h-11 w-full rounded-xl" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout>
      <div className="w-full max-w-[440px]">
        <div className="mb-8">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.24em] text-primary/80">Sign in</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-[2rem]">Welcome back</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Access your workspace.
          </p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/55 p-6 shadow-[0_24px_80px_-40px_color-mix(in_oklab,var(--primary),transparent_55%)] backdrop-blur-xl sm:p-7">
          <Suspense fallback={<LoginFormFallback />}>
            <GuestGuard>
              <LoginForm />
            </GuestGuard>
          </Suspense>
        </div>
      </div>
    </AuthLayout>
  );
}
