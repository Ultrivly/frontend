import type { CasePriority, CaseSettings, StatusCategory } from "@/lib/api/types";
import { cx } from "./ui";

const categoryDot: Record<StatusCategory, string> = {
  new: "bg-sky-500",
  open: "bg-amber-500",
  pending: "bg-violet-500",
  resolved: "bg-emerald-500",
  closed: "bg-zinc-400",
};

export function StatusBadge({
  status,
  category,
  settings,
}: {
  status: string;
  category: StatusCategory;
  settings?: CaseSettings;
}) {
  const label = settings?.statuses.find((s) => s.key === status)?.label ?? status;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden className={cx("size-2 rounded-full", categoryDot[category] ?? "bg-zinc-400")} />
      {label}
    </span>
  );
}

/**
 * Priorities are configurable per organization, so the marker is based on
 * where the priority ranks among the organization's own, not on its key.
 */
export function PriorityBadge({ priority, settings }: { priority: string; settings?: CaseSettings }) {
  const all: CasePriority[] = settings?.priorities ?? [];
  const found = all.find((p) => p.key === priority);
  const maxRank = Math.max(...all.map((p) => p.rank), 1);
  const level = found ? found.rank / maxRank : 0.5;
  const bars = level >= 1 ? 3 : level >= 0.7 ? 2 : level > 0.4 ? 1 : 0;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden className="flex h-3 items-end gap-px">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cx(
              "w-[3px] rounded-[1px]",
              i === 0 ? "h-1" : i === 1 ? "h-2" : "h-3",
              i < bars ? (bars === 3 ? "bg-danger" : "bg-foreground/70") : "bg-border",
            )}
          />
        ))}
      </span>
      <span className={cx(bars === 3 && "font-medium text-danger")}>{found?.label ?? priority}</span>
    </span>
  );
}
