import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GuestGuard } from "@/components/auth/guest-guard";
import { SignupForm } from "@/components/auth/signup-form";
import { Skeleton } from "@/components/ui/skeleton";

function SignupFormFallback() {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-9 w-full" /></div>
        <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-9 w-full" /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-full" /></div>
        <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-9 w-full" /></div>
      </div>
      <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-full" /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-9 w-full" /></div>
        <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-9 w-full" /></div>
      </div>
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export default function SignupPage() {
  return (
    <AuthShell
      wide
      title="Create your organization"
      description="Set up your tenant and admin account to get started with Convox."
    >
      <Suspense fallback={<SignupFormFallback />}>
        <GuestGuard>
          <SignupForm />
        </GuestGuard>
      </Suspense>
    </AuthShell>
  );
}
