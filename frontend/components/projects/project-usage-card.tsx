"use client";

import * as React from "react";
import { Activity, Clock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { projectsApi } from "@/lib/api/projects";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ProjectUsageStats } from "@/types/project";

type Props = {
  projectId: string;
  refreshKey?: number;
};

function formatBucketLabel(iso: string | null, bucket: "hour" | "day") {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  if (bucket === "hour") return d.toLocaleTimeString([], { hour: "numeric" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function UsageLineChart({
  points,
  bucket,
}: {
  points: ProjectUsageStats["points"];
  bucket: "hour" | "day";
}) {
  const width = 560;
  const height = 180;
  const pad = { top: 14, right: 12, bottom: 24, left: 28 };
  const iw = width - pad.left - pad.right;
  const ih = height - pad.top - pad.bottom;
  const maxY = Math.max(1, ...points.map((p) => p.count));

  const coords = points.map((p, i) => {
    const x = pad.left + (points.length <= 1 ? iw / 2 : (i / (points.length - 1)) * iw);
    const y = pad.top + ih - (p.count / maxY) * ih;
    return { x, y, p };
  });

  const lineD = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");
  const areaD = coords.length
    ? `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${(pad.top + ih).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(pad.top + ih).toFixed(1)} Z`
    : "";

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full" role="img" aria-label="Query usage over time">
      <defs>
        <linearGradient id="usageArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f6ca83" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#f6ca83" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, Math.ceil(maxY / 2), maxY].filter((v, i, a) => a.indexOf(v) === i).map((tick) => {
        const y = pad.top + ih - (tick / maxY) * ih;
        return (
          <g key={tick}>
            <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="currentColor" strokeOpacity="0.10" />
            <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.5">
              {tick}
            </text>
          </g>
        );
      })}
      {areaD ? <path d={areaD} fill="url(#usageArea)" /> : null}
      {lineD ? <path d={lineD} fill="none" stroke="#f6ca83" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {coords.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r="2.5" fill="#f6ca83" />
      ))}
      {coords.map((c, i) => {
        const every = bucket === "hour" ? 4 : Math.max(1, Math.ceil(coords.length / 6));
        if (i % every !== 0 && i !== coords.length - 1) return null;
        return (
          <text key={`l-${i}`} x={c.x} y={height - 5} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.5">
            {formatBucketLabel(c.p.bucket_start, bucket)}
          </text>
        );
      })}
    </svg>
  );
}

function UsageDonut({ used, limit }: { used: number; limit: number }) {
  const safeLimit = Math.max(limit, 1);
  const clampedUsed = Math.min(Math.max(used, 0), safeLimit);
  const remaining = Math.max(safeLimit - clampedUsed, 0);
  const radius = 54;
  const stroke = 12;
  const c = 2 * Math.PI * radius;
  const usedLen = (clampedUsed / safeLimit) * c;

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.10" strokeWidth={stroke} />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#f6ca83"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${usedLen} ${c - usedLen}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-foreground">{used}</span>
          <span className="text-[11px] text-muted-foreground">of {limit}</span>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Used</p>
          <p className="font-medium text-foreground">{used} queries</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Left</p>
          <p className="font-medium text-foreground">{remaining} queries</p>
        </div>
        <p className="text-xs text-muted-foreground">Hard limit: {limit}</p>
      </div>
    </div>
  );
}

export function ProjectUsageCard({ projectId, refreshKey = 0 }: Props) {
  const [bucket, setBucket] = React.useState<"hour" | "day">("day");
  const [stats, setStats] = React.useState<ProjectUsageStats | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await projectsApi.getUsage(projectId, { bucket, days: 30 });
      setStats(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load usage stats."));
    } finally {
      setIsLoading(false);
    }
  }, [projectId, bucket]);

  React.useEffect(() => {
    void load();
  }, [load, refreshKey]);

  if (isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-4 w-4 text-[#f6ca83] light:text-[#8a6524]" />
                Query usage
              </CardTitle>
              <CardDescription>When queries were used ({bucket === "hour" ? "last 24 hours" : "last 30 days"}).</CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              <Button type="button" size="sm" variant={bucket === "day" ? "secondary" : "outline"} onClick={() => setBucket("day")} className="h-8 px-2.5">
                Day
              </Button>
              <Button type="button" size="sm" variant={bucket === "hour" ? "secondary" : "outline"} onClick={() => setBucket("hour")} className="h-8 px-2.5">
                Hour
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {stats.points.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-sm text-muted-foreground">No completed queries in this period.</div>
          ) : (
            <UsageLineChart points={stats.points} bucket={bucket} />
          )}
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Clock className="h-3 w-3" />
            {stats.is_unlimited ? "Unlimited mode (tracking only)" : "Counts successful answered queries"}
          </p>
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card/45 backdrop-blur-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Query limit</CardTitle>
          <CardDescription>
            {stats.remaining} of {stats.limit} queries left
            {stats.is_unlimited ? " (limit not enforced)" : ""}.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <UsageDonut used={stats.used} limit={stats.limit} />
        </CardContent>
      </Card>
    </div>
  );
}
