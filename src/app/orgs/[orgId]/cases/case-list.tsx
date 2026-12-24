"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { mutate } from "swr";
import { CaseTable } from "@/components/cases/case-table";
import { useAction } from "@/components/feedback";
import {
  Badge,
  Button,
  Checkbox,
  CheckboxGroup,
  Dialog,
  Field,
  Input,
  Select,
  TagInput,
  cx,
} from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi, useCaseSettings, useCases, useTeams, useWorkspaces } from "@/lib/api/hooks";
import type { CaseFilterValue, CaseSettings, Channel, SavedView, StatusCategory } from "@/lib/api/types";
import { CHANNEL_LABELS } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";

const ACTIVE: StatusCategory[] = ["new", "open", "pending"];

const VIEWS = [
  { key: "active", label: "Active" },
  { key: "mine", label: "Assigned to me" },
  { key: "unassigned", label: "Unassigned" },
  { key: "resolved", label: "Resolved" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
] as const;

type ViewKey = (typeof VIEWS)[number]["key"];

function statusKeys(settings: CaseSettings, categories: StatusCategory[]) {
  return settings.statuses.filter((s) => categories.includes(s.category)).map((s) => s.key);
}

function tabFilter(view: ViewKey, settings: CaseSettings, userId: string): CaseFilterValue {
  const active = statusKeys(settings, ACTIVE);
  switch (view) {
    case "active":
      return { status: active };
    case "mine":
      return { status: active, assignee_user_id: userId };
    case "unassigned":
      return { status: active, unassigned: true };
    case "resolved":
      return { status: statusKeys(settings, ["resolved"]) };
    case "closed":
      return { status: statusKeys(settings, ["closed"]) };
    case "all":
      return {};
  }
}

/** Extra filters live in the URL so a filtered list can be shared or bookmarked. */
const PARAMS = ["q", "workspace_id", "status", "priority", "team_id", "assignee_user_id", "channel_id", "tags", "sla_breached", "created_after", "created_before"] as const;
const LIST_PARAMS = new Set(["status", "priority", "tags"]);

function filterFromParams(params: URLSearchParams): CaseFilterValue {
  const f: Record<string, unknown> = {};
  for (const key of PARAMS) {
    const v = params.get(key);
    if (!v) continue;
    if (LIST_PARAMS.has(key)) f[key] = v.split(",").filter(Boolean);
    else if (key === "sla_breached") f[key] = v === "true";
    else f[key] = v;
  }
  return f as CaseFilterValue;
}

export function filterToParams(filter: CaseFilterValue) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filter)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    if (Array.isArray(v)) {
      if (v.length) p.set(k, v.join(","));
    } else p.set(k, String(v));
  }
  return p;
}

export function CaseList() {
  const { orgId, me } = useOrg();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const view = (VIEWS.find((v) => v.key === params.get("view"))?.key ?? "active") as ViewKey;
  const extra = useMemo(() => filterFromParams(new URLSearchParams(params.toString())), [params]);
  const [search, setSearch] = useState(extra.q ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  const settings = useCaseSettings(orgId);
  const filter = useMemo(() => {
    if (!settings.data || !me) return null;
    const base = tabFilter(view, settings.data, me.user.id);
    // Explicit filters win over the tab's defaults.
    const merged: CaseFilterValue = { ...base, ...extra };
    if (extra.assignee_user_id) delete merged.unassigned;
    return merged;
  }, [view, settings.data, me, extra]);
  const cases = useCases(orgId, filter);

  function setParams(next: Record<string, string | null>) {
    const merged = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) merged.set(k, v);
      else merged.delete(k);
    }
    const query = merged.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  // Search as the user types, after a short pause.
  useEffect(() => {
    if (search.trim() === (extra.q ?? "")) return;
    const timer = setTimeout(() => setParams({ q: search.trim() || null }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const extraCount = Object.keys(extra).filter((k) => k !== "q").length;

  return (
    <div className="flex flex-col">
      <header className="border-b border-border bg-background/90 backdrop-blur lg:sticky lg:top-0 lg:z-10">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 pt-4 sm:px-6 lg:pt-5">
          <h1 className="text-lg font-semibold tracking-tight">Cases</h1>
          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
            <Input
              type="search"
              aria-label="Search cases"
              placeholder="Search subject and description"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-auto sm:flex-1 lg:w-72 lg:flex-none"
            />
            <Button variant="secondary" onClick={() => setFiltersOpen(true)}>
              Filters
              {extraCount > 0 && <Badge tone="accent">{extraCount}</Badge>}
            </Button>
            <Button variant="secondary" onClick={() => setSaveOpen(true)} disabled={!filter}>
              Save view
            </Button>
            <Link
              href={`/orgs/${orgId}/cases/new`}
              className="inline-flex h-9 pointer-coarse:h-10 items-center max-sm:ml-auto rounded-md bg-accent px-3.5 font-medium text-white hover:brightness-110"
            >
              New case
            </Link>
          </div>
        </div>
        <nav aria-label="Case views" className="flex gap-1 overflow-x-auto px-2 pt-3 sm:px-4">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              onClick={() => setParams({ view: v.key === "active" ? null : v.key })}
              aria-current={view === v.key ? "page" : undefined}
              className={cx(
                "shrink-0 whitespace-nowrap border-b-2 px-2.5 pb-2.5 pt-1 transition-colors pointer-coarse:pt-2",
                view === v.key ? "border-accent font-medium text-foreground" : "border-transparent text-muted hover:text-foreground",
              )}
            >
              {v.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="px-4 py-4 sm:px-6">
        {extraCount > 0 && (
          <div className="mb-3 flex items-center gap-2 text-muted">
            <span>
              {extraCount} filter{extraCount === 1 ? "" : "s"} applied
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => router.replace(view === "active" ? pathname : `${pathname}?view=${view}`)}
            >
              Clear
            </Button>
          </div>
        )}
        <CaseTable
          rows={cases.rows}
          loading={!filter || cases.loading}
          error={settings.error ?? cases.error}
          hasMore={cases.hasMore}
          loadingMore={cases.loadingMore}
          onLoadMore={cases.loadMore}
          empty={
            extra.q || extraCount
              ? { title: "No cases match", body: "Try different words or fewer filters." }
              : { title: "No cases here", body: "Cases from every channel show up here as they arrive." }
          }
        />
      </div>

      {filtersOpen && settings.data && (
        <FiltersDialog
          settings={settings.data}
          value={extra}
          onClose={() => setFiltersOpen(false)}
          onApply={(f) => {
            const p = filterToParams({ ...f, q: extra.q });
            if (view !== "active") p.set("view", view);
            const qs = p.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname);
            setFiltersOpen(false);
          }}
        />
      )}
      {filter && <SaveViewDialog open={saveOpen} onClose={() => setSaveOpen(false)} filter={filter} />}
    </div>
  );
}

function FiltersDialog({
  settings,
  value,
  onClose,
  onApply,
}: {
  settings: CaseSettings;
  value: CaseFilterValue;
  onClose: () => void;
  onApply: (filter: CaseFilterValue) => void;
}) {
  const { orgId, members } = useOrg();
  const workspaces = useWorkspaces(orgId).data;
  const teams = useTeams(orgId).data;
  const channels = useApi<Channel[]>(`${org(orgId)}/channels`, "channels", { shouldRetryOnError: false }).data;
  const [f, setF] = useState<CaseFilterValue>(value);
  const set = (patch: Partial<CaseFilterValue>) => setF((prev) => ({ ...prev, ...patch }));

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title="Filter cases"
      description="These narrow the selected tab. Picking statuses here replaces the tab’s statuses."
      footer={
        <>
          <Button variant="ghost" onClick={() => setF({})}>
            Reset
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onApply(f)}>Apply</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Workspace">
          <Select value={f.workspace_id ?? ""} onChange={(e) => set({ workspace_id: e.target.value || undefined })}>
            <option value="">Any</option>
            {workspaces?.filter((w) => !w.deleted_at).map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Assignee">
          <Select value={f.assignee_user_id ?? ""} onChange={(e) => set({ assignee_user_id: e.target.value || undefined })}>
            <option value="">Anyone</option>
            {members?.map((m) => (
              <option key={m.user_id} value={m.user_id}>
                {m.display_name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Team">
          <Select value={f.team_id ?? ""} onChange={(e) => set({ team_id: e.target.value || undefined })}>
            <option value="">Any</option>
            {teams?.filter((t) => !t.archived_at).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Channel">
          <Select value={f.channel_id ?? ""} onChange={(e) => set({ channel_id: e.target.value || undefined })}>
            <option value="">Any</option>
            {channels?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({CHANNEL_LABELS[c.kind] ?? c.kind})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Created after">
          <Input
            type="date"
            value={f.created_after?.slice(0, 10) ?? ""}
            onChange={(e) => set({ created_after: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
          />
        </Field>
        <Field label="Created before">
          <Input
            type="date"
            value={f.created_before?.slice(0, 10) ?? ""}
            onChange={(e) => set({ created_before: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
          />
        </Field>
        <Field label="Tags" hint="Cases with all of these tags." className="sm:col-span-2">
          <TagInput value={f.tags ?? []} onChange={(tags) => set({ tags: tags.length ? tags : undefined })} placeholder="Type a tag and press Enter" />
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-2 font-medium">Status</p>
          <CheckboxGroup
            columns={3}
            options={settings.statuses.map((s) => ({ value: s.key, label: s.label }))}
            value={f.status ?? []}
            onChange={(status) => set({ status: status.length ? status : undefined })}
          />
        </div>
        <div className="sm:col-span-2">
          <p className="mb-2 font-medium">Priority</p>
          <CheckboxGroup
            columns={4}
            options={settings.priorities.map((p) => ({ value: p.key, label: p.label }))}
            value={f.priority ?? []}
            onChange={(priority) => set({ priority: priority.length ? priority : undefined })}
          />
        </div>
        <Checkbox
          className="sm:col-span-2"
          label="Only cases that breached their SLA"
          checked={f.sla_breached ?? false}
          onChange={(e) => set({ sla_breached: e.target.checked || undefined })}
        />
      </div>
    </Dialog>
  );
}

function SaveViewDialog({ open, onClose, filter }: { open: boolean; onClose: () => void; filter: CaseFilterValue }) {
  const { orgId } = useOrg();
  const router = useRouter();
  const [name, setName] = useState("");
  const [shared, setShared] = useState(false);
  const { busy, run } = useAction();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Save as view"
      description="Saved views appear in the sidebar with the current tab, search and filters."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={busy || !name.trim()}
            onClick={() =>
              run(async () => {
                // The backend reads list filters in saved views as comma-separated strings.
                const clean = Object.fromEntries(
                  Object.entries(filter)
                    .filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0))
                    .map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : v]),
                );
                const { view } = await http.post<{ view: SavedView }>(`${org(orgId)}/views`, {
                  name: name.trim(),
                  filter: clean,
                  shared,
                });
                await mutate(`${org(orgId)}/views`);
                onClose();
                router.push(`/orgs/${orgId}/views/${view.id}`);
              }, "View saved")
            }
          >
            Save view
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Checkbox label="Share with everyone in the organization" checked={shared} onChange={(e) => setShared(e.target.checked)} />
      </div>
    </Dialog>
  );
}
