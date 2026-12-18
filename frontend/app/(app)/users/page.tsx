"use client";

import { UserCircle2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";

function getInitials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export default function UsersPage() {
  const { session } = useAuth();
  const user = session?.user;
  const tenant = session?.tenant;

  const displayName = user?.username || user?.email || "User";
  const initials = getInitials(user?.username || user?.email || "U");

  return (
    <div className="space-y-6">
      <Card className="border-border/60 bg-card/45 p-6 backdrop-blur-sm">
        <div className="flex items-start gap-4">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-background/60 text-sm font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Current user</p>
              <h2 className="mt-1 truncate text-xl font-semibold text-foreground">{displayName}</h2>
              <p className="truncate text-sm text-muted-foreground">{user?.email ?? "—"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="rounded-full capitalize">
                {user?.role ?? "member"}
              </Badge>
              {user?.is_active ? (
                <Badge variant="outline" className="rounded-full">Active</Badge>
              ) : (
                <Badge variant="destructive" className="rounded-full">Inactive</Badge>
              )}
              {user?.email_verified ? (
                <Badge variant="outline" className="rounded-full">Verified</Badge>
              ) : null}
            </div>
          </div>
        </div>
      </Card>

      <Card className="border-border/60 bg-card/45 p-6 backdrop-blur-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Workspace</p>
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Tenant</span>
            <span className="font-medium text-foreground">{tenant?.name ?? "—"}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Subdomain</span>
            <span className="font-medium text-foreground">{tenant?.subdomain ?? "—"}</span>
          </div>
        </div>
      </Card>

      {!user ? (
        <Card className="border-border/60 bg-card/45 p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserCircle2 className="h-4 w-4" />
            <span>No user data available.</span>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
