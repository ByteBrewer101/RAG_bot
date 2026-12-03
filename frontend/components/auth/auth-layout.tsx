"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

type AuthLayoutProps = {
  children: ReactNode;
  className?: string;
};

export function AuthLayout({ children, className }: AuthLayoutProps) {
  const { theme, toggleTheme } = useTheme();
  const reduce = useReducedMotion();

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <AuthBackground reduceMotion={Boolean(reduce)} />

      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="group inline-flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/12 text-sm font-semibold text-primary ring-1 ring-primary/20 transition-transform duration-300 group-hover:scale-[1.03]">
            <span className="font-[family-name:var(--font-caveat)] text-xl leading-none">C</span>
          </span>
          <span className="font-[family-name:var(--font-caveat)] text-3xl leading-none tracking-tight text-foreground/95 transition-colors duration-300 group-hover:text-primary">
            CoNvoX
          </span>
        </Link>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="h-9 w-9 rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
          aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all duration-300 [.light_&]:-rotate-90 [.light_&]:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all duration-300 [.light_&]:rotate-0 [.light_&]:scale-100" />
        </Button>
      </header>

      <main className={cn("relative z-10 flex min-h-[calc(100vh-5.25rem)] items-center justify-center px-5 pb-10 sm:px-8", className)}>
        {children}
      </main>
    </div>
  );
}

function AuthBackground({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_-10%,color-mix(in_oklab,var(--primary),transparent_88%),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_45%_at_80%_100%,color-mix(in_oklab,var(--accent),transparent_92%),transparent_72%)]" />
      <div
        className="absolute inset-0 opacity-[0.35] [.light_&]:opacity-[0.22]"
        style={{
          backgroundImage:
            "linear-gradient(to right, color-mix(in oklab, var(--border), transparent 35%) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--border), transparent 35%) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse 65% 55% at 50% 35%, black, transparent)",
          WebkitMaskImage: "radial-gradient(ellipse 65% 55% at 50% 35%, black, transparent)",
        }}
      />

      <motion.div
        className="absolute -top-24 left-[10%] h-72 w-72 rounded-full bg-primary/10 blur-3xl [.light_&]:bg-primary/15"
        animate={reduceMotion ? undefined : { x: [0, 24, 0], y: [0, 18, 0], scale: [1, 1.04, 1] }}
        transition={reduceMotion ? undefined : { duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[-6rem] right-[8%] h-80 w-80 rounded-full bg-accent/10 blur-3xl [.light_&]:bg-accent/20"
        animate={reduceMotion ? undefined : { x: [0, -20, 0], y: [0, -24, 0], scale: [1, 1.06, 1] }}
        transition={reduceMotion ? undefined : { duration: 16, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
      />
      <motion.div
        className="absolute left-[55%] top-[18%] h-40 w-40 rounded-full border border-primary/15 [.light_&]:border-primary/20"
        animate={reduceMotion ? undefined : { y: [0, -10, 0], rotate: [0, 8, 0], opacity: [0.45, 0.7, 0.45] }}
        transition={reduceMotion ? undefined : { duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[22%] left-[12%] h-24 w-24 rounded-2xl border border-accent/15 rotate-12 [.light_&]:border-accent/25"
        animate={reduceMotion ? undefined : { y: [0, 12, 0], rotate: [12, 18, 12], opacity: [0.3, 0.55, 0.3] }}
        transition={reduceMotion ? undefined : { duration: 11, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
      />
    </div>
  );
}
