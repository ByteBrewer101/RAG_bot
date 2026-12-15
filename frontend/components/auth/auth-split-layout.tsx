"use client";

import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/layout/navbar";
import { GuestGuard } from "@/components/auth/guest-guard";
import authIllustrationAsset from "@/assets/auth.svg";
import authIllustrationLightAsset from "@/assets/auth-light.svg";

type AuthSplitLayoutProps = {
  children: ReactNode;
  illustration?: ReactNode;
  className?: string;
};

export function AuthSplitLayout({
  children,
  illustration,
  className,
}: AuthSplitLayoutProps) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-transparent text-foreground lg:h-[100dvh] lg:overflow-hidden">
      <Navbar variant="auth" />

      <main className="flex min-h-0 flex-1 items-start px-4 pb-6 pt-24 sm:px-6 sm:pb-8 sm:pt-28 lg:px-8 lg:pb-6 lg:pt-28">
        <div
          className={cn(
            "mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-6 lg:min-h-0 lg:grid-cols-2 lg:gap-10 lg:pt-[clamp(0.5rem,3vh,2.5rem)]",
            className,
          )}
        >
          {/* Left: form */}
          <div className="flex min-w-0 flex-col items-center justify-start py-1 lg:order-1">
            <div className="mx-auto flex w-full max-w-[520px] flex-col">
              <Suspense fallback={<div className="w-full" aria-hidden="true" />}>
                <GuestGuard>{children}</GuestGuard>
              </Suspense>
            </div>
          </div>

          {/* Right: illustration (hidden on mobile) */}
          <div className="relative hidden min-h-[340px] overflow-hidden rounded-[24px] sm:min-h-[440px] lg:order-2 lg:block lg:h-[min(calc(100dvh-10rem),760px)] lg:translate-x-16">
            {illustration ?? (
              <div className="relative h-full w-full">
                <Image
                  src={authIllustrationLightAsset}
                  alt="Secure authentication illustration"
                  fill
                  priority
                  unoptimized
                  className="theme-light-only object-cover lg:origin-center lg:scale-110"
                  sizes="(min-width: 1280px) 52vw, (min-width: 1024px) 56vw, 100vw"
                />
                <Image
                  src={authIllustrationAsset}
                  alt="Secure authentication illustration"
                  fill
                  priority
                  unoptimized
                  className="theme-dark-only object-cover lg:origin-center lg:scale-110"
                  sizes="(min-width: 1280px) 52vw, (min-width: 1024px) 56vw, 100vw"
                />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
