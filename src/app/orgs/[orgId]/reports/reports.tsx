"use client";

import { useMemo, useState } from "react";
import { Alert, Button, Card, Field, Input, PageHeader, Select, Spinner } from "@/components/ui";
import { org } from "@/lib/api/client";
import { useApi, useCaseSettings, useTeams, useWorkspaces } from "@/lib/api/hooks";
import type { Bucket, ReportSummary } from "@/lib/api/types";
import { withQuery } from "@/lib/api/client";
import { useMemberName, useOrg } from "@/lib/org-context";
import { SM, useMediaQuery } from "@/lib/use-media-query";

const day = (d: Date) => d.toISOString().slice(0, 10);

function hours(h: number | null) {
  if (h === null || h === undefined) return "—";
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (h < 48) return `${h.toFixed(1)} h`;
  return `${(h / 24).toFixed(1)} days`;
}

export function Reports() {
  const { orgId } = useOrg();
  const today = new Date();
  const [from, setFrom] = useState(day(new Date(today.getTime() - 29 * 86400000)));
  const [to, setTo] = useState(day(today));
  const [workspace, setWorkspace] = useState("");
  const workspaces = useWorkspaces(orgId).data;
  const path = withQuery(`${org(orgId)}/reports/summary`, {
    from: new Date(from + "T00:00:00").toISOString(),
    // The range is inclusive of the end day.
    to: new Date(new Date(to + "T00:00:00").getTime() + 86400000).toISOString(),
    workspace_id: workspace || undefined,
  });
  const report = useApi<ReportSummary>(path);
  const r = report.data;
  const def = (k: string) => r?.definitions[k];

  return (
    <div className="px-4 py-5 sm:px-6">
      <PageHeader title="Reports" />
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <Field label="From"><Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
        {workspaces && workspaces.length > 1 && (
          <Field label="Workspace">
            <Select value={workspace} onChange={(e) => setWorkspace(e.target.value)}>
              <option value="">All workspaces</option>
              {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </Field>
        )}
      </div>
      {report.error ? (
        <Alert>{report.error.message}</Alert>
      ) : !r ? (
        <Spinner />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Stat label="Cases created" value={r.created.toLocaleString()} title={def("created")} />
            <Stat label="Cases resolved" value={r.resolved.toLocaleString()} title={def("resolved")} />
            <Stat label="First response" value={hours(r.first_response_hours.median)} sub={`median · average ${hours(r.first_response_hours.average)}`} title={def("first_response_hours")} />
            <Stat label="Time to resolve" value={hours(r.resolution_hours.median)} sub={`median · average ${hours(r.resolution_hours.average)}`} title={def("resolution_hours")} />
          </div>
          <Card title="Created and resolved per day">
            <DailyChart daily={r.daily} />
          </Card>
          <Breakdowns r={r} />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub, title }: { label: string; value: string; sub?: string; title?: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-3 sm:p-4" title={title}>
      <p className="text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

const SERIES = [
  { key: "created" as const, label: "Created", color: "var(--series-1)" },
  { key: "resolved" as const, label: "Resolved", color: "var(--series-2)" },
];

function DailyChart({ daily }: { daily: ReportSummary["daily"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  // The drawing scales to its container, so a phone gets a narrower one to keep labels readable.
  const wide = useMediaQuery(SM);
  const W = wide ? 800 : 360, H = 220, L = 36, R = 12, T = 12, B = 24;
  const max = Math.max(1, ...daily.flatMap((d) => [d.created, d.resolved]));
  const niceMax = Math.ceil(max / 5) * 5 || 5;
  const x = (i: number) => L + (daily.length <= 1 ? 0 : (i / (daily.length - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / niceMax) * (H - T - B);
  const ticks = [0, niceMax / 2, niceMax];
  const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  if (daily.length === 0) return <p className="text-muted">No cases in this period.</p>;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <ul className="flex gap-4" aria-label="Legend">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5 text-muted">
              <span aria-hidden className="h-0.5 w-4 rounded" style={{ background: s.color }} />
              {s.label}
            </li>
          ))}
        </ul>
        <Button size="sm" variant="ghost" onClick={() => setAsTable(!asTable)}>{asTable ? "Show chart" : "Show table"}</Button>
      </div>
      {asTable ? (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-xs text-muted"><tr><th className="py-1 font-medium">Day</th><th className="py-1 font-medium">Created</th><th className="py-1 font-medium">Resolved</th></tr></thead>
            <tbody>
              {daily.map((d) => (
                <tr key={d.day} className="border-t border-border"><td className="py-1">{fmt(d.day)}</td><td>{d.created}</td><td>{d.resolved}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Cases created and resolved per day" onMouseLeave={() => setHover(null)}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
                <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="var(--muted)">{t}</text>
              </g>
            ))}
            {[0, Math.floor((daily.length - 1) / 2), daily.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => (
              <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === daily.length - 1 ? "end" : "middle"} fontSize={11} fill="var(--muted)">
                {fmt(daily[i].day)}
              </text>
            ))}
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />}
            {SERIES.map((s) => (
              <polyline key={s.key} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={daily.map((d, i) => `${x(i)},${y(d[s.key])}`).join(" ")} />
            ))}
            {hover !== null &&
              SERIES.map((s) => <circle key={s.key} cx={x(hover)} cy={y(daily[hover][s.key])} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />)}
            {daily.map((_, i) => {
              const w = (W - L - R) / Math.max(1, daily.length - 1);
              return <rect key={i} x={x(i) - w / 2} y={T} width={w} height={H - T - B} fill="transparent" onMouseEnter={() => setHover(i)} />;
            })}
          </svg>
          {hover !== null && (
            <div
              className="pointer-events-none absolute top-0 rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-md"
              style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > daily.length / 2 ? "-110%" : "10%"})` }}
            >
              <p className="mb-1 font-medium">{fmt(daily[hover].day)}</p>
              {SERIES.map((s) => (
                <p key={s.key} className="flex items-center gap-1.5">
                  <span aria-hidden className="h-0.5 w-3 rounded" style={{ background: s.color }} />
                  {s.label} <span className="ml-auto pl-3 font-medium tabular-nums">{daily[hover][s.key]}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Breakdowns({ r }: { r: ReportSummary }) {
  const { orgId } = useOrg();
  const settings = useCaseSettings(orgId).data;
  const teams = useTeams(orgId).data;
  const memberName = useMemberName();
  const sections = useMemo(
    () => [
      { title: "Open by status", data: r.open_by_status, label: (k: string | null) => settings?.statuses.find((s) => s.key === k)?.label ?? k ?? "—", def: r.definitions.open_by_status },
      { title: "Open by priority", data: r.open_by_priority, label: (k: string | null) => settings?.priorities.find((p) => p.key === k)?.label ?? k ?? "—", def: r.definitions.open_by_priority },
      { title: "Open by team", data: r.open_by_team, label: (k: string | null) => (k ? (teams?.find((t) => t.id === k)?.name ?? "Team") : "No team"), def: r.definitions.open_by_team },
      { title: "Open by assignee", data: r.open_by_assignee, label: (k: string | null) => (k ? (memberName(k) ?? "Member") : "Unassigned"), def: r.definitions.open_by_assignee },
      { title: "Workflow runs", data: r.workflow_runs, label: (k: string | null) => k ?? "—", def: r.definitions.workflow_runs },
    ],
    [r, settings, teams, memberName],
  );
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {sections.map((s) => (
        <Card key={s.title} title={s.title} description={s.def}>
          <BarList data={s.data} label={s.label} />
        </Card>
      ))}
    </div>
  );
}

function BarList({ data, label }: { data: Bucket[]; label: (k: string | null) => string }) {
  if (data.length === 0) return <p className="text-muted">Nothing to show.</p>;
  const sorted = [...data].sort((a, b) => b.count - a.count);
  const max = Math.max(...sorted.map((d) => d.count), 1);
  return (
    <ul className="flex flex-col gap-2">
      {sorted.map((d) => (
        <li key={d.key ?? "none"} className="grid grid-cols-[6.5rem_1fr_2.5rem] sm:grid-cols-[8rem_1fr_3rem] items-center gap-3" title={`${label(d.key)}: ${d.count}`}>
          <span className="truncate">{label(d.key)}</span>
          <span className="h-2 rounded-r bg-hover">
            <span className="block h-2 rounded-r" style={{ width: `${(d.count / max) * 100}%`, background: "var(--series-1)" }} />
          </span>
          <span className="text-right tabular-nums">{d.count}</span>
        </li>
      ))}
    </ul>
  );
}
