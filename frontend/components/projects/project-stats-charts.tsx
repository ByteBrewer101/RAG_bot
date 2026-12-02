import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProjectRegistryEntry } from "@/lib/projects/registry";

type ProjectStatsChartsProps = {
  projects: ProjectRegistryEntry[];
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function StatusDonut({ projects }: { projects: ProjectRegistryEntry[] }) {
  const active = projects.filter((p) => p.is_active).length;
  const inactive = projects.length - active;
  const total = projects.length || 1;
  const segments = [
    { key: "active", label: "Active", count: active, color: "#949d6a" },
    { key: "inactive", label: "Inactive", count: inactive, color: "#6b7280" },
  ] as const;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" className="text-secondary/40" strokeWidth="10" />
          {segments.map((seg) => {
            const dash = (seg.count / total) * circumference;
            const gap = circumference - dash;
            const circle = (
              <circle
                key={seg.key}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="10"
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return circle;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-foreground">{projects.length}</span>
          <span className="text-[11px] text-muted-foreground">Projects</span>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {segments.map((seg) => (
          <div key={seg.key} className="flex items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="text-muted-foreground">{seg.label}</span>
            </div>
            <span className="font-medium text-foreground">{seg.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProjectStatsCharts({ projects }: ProjectStatsChartsProps) {
  const active = projects.filter((p) => p.is_active).length;
  const inactive = projects.length - active;
  const recent = [...projects]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-4">
      <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Workspace overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-border/50 bg-background/30 p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total</p>
              <p className="mt-1 text-xl font-semibold text-foreground">{projects.length}</p>
            </div>
            <div className="rounded-xl border border-border/50 bg-background/30 p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Active</p>
              <p className="mt-1 text-xl font-semibold text-foreground">{active}</p>
            </div>
            <div className="rounded-xl border border-border/50 bg-background/30 p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Inactive</p>
              <p className="mt-1 text-xl font-semibold text-foreground">{inactive}</p>
            </div>
          </div>
          <StatusDonut projects={projects} />
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recently updated</CardTitle>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">Projects you create will appear here.</p>
          ) : (
            <div className="space-y-3">
              {recent.map((project) => (
                <div key={project.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{project.name}</p>
                    <p className="text-xs text-muted-foreground">{project.is_active ? "Active" : "Inactive"}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(project.updated_at)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
