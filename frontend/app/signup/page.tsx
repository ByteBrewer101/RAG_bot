import { Suspense } from "react";
import { GuestGuard } from "@/components/auth/guest-guard";
import { SignupForm } from "@/components/auth/signup-form";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Skeleton } from "@/components/ui/skeleton";

function SignupFormFallback() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-11 w-full rounded-xl" /></div>
        <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-11 w-full rounded-xl" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-11 w-full rounded-xl" /></div>
        <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-11 w-full rounded-xl" /></div>
      </div>
      <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-11 w-full rounded-xl" /></div>
      <Skeleton className="h-11 w-full rounded-xl" />
    </div>
  );
}

export default function SignupPage() {
  return (
    <AuthLayout className="items-stretch py-4 sm:py-8">
      <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
        <section className="flex flex-col justify-center px-1 py-2 lg:py-8">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.24em] text-primary/80">Get started</p>
          <h1 className="max-w-md text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Create your organization workspace.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Set up your tenant and admin account in one step.
          </p>

          <div className="mt-8 hidden max-w-sm space-y-4 lg:block">
            {[
              { title: "Isolated tenant", desc: "Your data and users stay scoped to your organization." },
              { title: "Admin ready", desc: "Start managing projects and documents right away." },
            ].map((item) => (
              <div key={item.title} className="flex gap-3 rounded-xl border border-border/50 bg-card/30 px-4 py-3 backdrop-blur-sm">
                <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/80" />
                <div>
                  <p className="text-sm font-medium text-foreground/90">{item.title}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex items-center">
          <div className="w-full rounded-2xl border border-border/60 bg-card/55 p-6 shadow-[0_24px_80px_-40px_color-mix(in_oklab,var(--primary),transparent_55%)] backdrop-blur-xl sm:p-7">
            <div className="mb-6">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Organization details</h2>
              <p className="mt-1 text-sm text-muted-foreground">All fields required unless marked optional.</p>
            </div>
            <Suspense fallback={<SignupFormFallback />}>
              <GuestGuard>
                <SignupForm />
              </GuestGuard>
            </Suspense>
          </div>
        </section>
      </div>
    </AuthLayout>
  );
}
