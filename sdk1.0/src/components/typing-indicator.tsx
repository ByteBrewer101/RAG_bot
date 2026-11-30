import { cn } from "../lib/cn";

export function TypingIndicator({ className }: { className?: string }) {
  return (
    <div className={cn("inline-flex items-center gap-1 px-1 py-1", className)} aria-label="Assistant is typing">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70 animate-convox-dot"
          style={{ animationDelay: `${i * 0.16}s` }}
        />
      ))}
    </div>
  );
}
