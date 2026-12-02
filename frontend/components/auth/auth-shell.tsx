"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { BlurFade } from "@/components/ui/blur-fade";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
};

export function AuthShell({ title, description, children, footer, wide = false }: AuthShellProps) {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const tabValue = pathname?.startsWith("/signup") ? "signup" : "login";

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-6 sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,color-mix(in_oklab,var(--primary),transparent_85%),transparent_70%)]" />

      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-full border-border/60 bg-card/70 backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:bg-accent/20"
              aria-label="Toggle theme"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all duration-300 [.light_&]:-rotate-90 [.light_&]:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all duration-300 [.light_&]:rotate-0 [.light_&]:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem onClick={() => setTheme("light")} className="gap-2">
              <Sun className="h-4 w-4" />
              Light
              {theme === "light" ? <span className="ml-auto text-xs text-primary">Active</span> : null}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme("default")} className="gap-2">
              <Moon className="h-4 w-4" />
              Dark
              {theme === "default" ? <span className="ml-auto text-xs text-primary">Active</span> : null}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className={cn("relative w-full", wide ? "max-w-[42rem]" : "max-w-md")}>
        <BlurFade delay={0.02} duration={0.35} offset={8} blur="10px">
          <div className="mb-4 flex flex-col items-center text-center">
            <Avatar className="mb-3 h-11 w-11 ring-1 ring-border/60 ring-offset-2 ring-offset-background">
              <AvatarFallback className="bg-primary/15 font-[family-name:var(--font-caveat)] text-xl font-bold text-primary">
                C
              </AvatarFallback>
            </Avatar>
            <Link
              href="/"
              className="inline-block font-[family-name:var(--font-caveat)] text-4xl font-bold tracking-[0.01em] text-foreground transition-colors duration-300 hover:text-primary"
            >
              CoNvoX
            </Link>
            <div className="mt-2 flex items-center justify-center gap-2">
              <Separator className="w-8 bg-border/60" />
              <Badge variant="secondary" className="px-2.5 py-0 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Workspace
              </Badge>
              <Separator className="w-8 bg-border/60" />
            </div>
          </div>
        </BlurFade>

        <BlurFade delay={0.08} duration={0.4} offset={10} blur="12px">
          <Card className="overflow-hidden border-border/60 bg-card/80 shadow-2xl shadow-primary/5 backdrop-blur-md">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
            <CardHeader className={cn("space-y-1 text-center", wide ? "px-6 pb-2 pt-5 sm:px-7" : "px-6 pb-2 pt-5")}>
              <CardTitle className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</CardTitle>
              <CardDescription className="text-sm leading-relaxed">{description}</CardDescription>
              <div className="pt-3">
                <Tabs value={tabValue} onValueChange={(v) => router.push(v === "signup" ? "/signup" : "/login")}>
                  <TabsList className="grid h-9 w-full grid-cols-2 bg-muted/60">
                    <TabsTrigger value="login" className="text-xs sm:text-sm">Log in</TabsTrigger>
                    <TabsTrigger value="signup" className="text-xs sm:text-sm">Sign up</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </CardHeader>
            <CardContent className={cn(wide ? "px-6 pb-5 pt-3 sm:px-7" : "px-6 pb-5 pt-3")}>
              {children}
              {footer ? <div className="pt-4 text-center text-sm text-muted-foreground">{footer}</div> : null}
            </CardContent>
          </Card>
        </BlurFade>

        <BlurFade delay={0.16} duration={0.35} offset={6} blur="8px">
          <p className="mt-4 text-center text-xs text-muted-foreground/80">
            Secure access to your organization&apos;s knowledge base.
          </p>
        </BlurFade>
      </div>
    </div>
  );
}
