import { MessageSquare, X } from "lucide-react";
import { Button } from "./ui/button";

interface ChatHeaderProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export function ChatHeader({ title, subtitle, onClose }: ChatHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3 border-b bg-card/95 px-4 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground ring-1 ring-border">
          <MessageSquare className="size-4" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-foreground">{title}</div>
          {subtitle && <div className="truncate text-xs text-muted-foreground">{subtitle}</div>}
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onClose}
        aria-label="Close chat"
        className="h-8 w-8 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
