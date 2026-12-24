"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

// Buttons

type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-60",
        size === "md" ? "h-9 px-3.5 pointer-coarse:h-10" : "h-7 px-2.5 text-xs pointer-coarse:h-9",
        variant === "primary" && "bg-accent text-white hover:brightness-110",
        variant === "secondary" && "border border-border bg-surface hover:bg-hover",
        variant === "ghost" && "text-muted hover:bg-hover hover:text-foreground",
        variant === "danger" && "bg-danger text-white hover:brightness-110",
        className,
      )}
    />
  );
}

// Form controls

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="font-medium">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-muted">{hint}</span>}
      {error && <span className="text-xs text-danger">{error}</span>}
    </label>
  );
}

const control =
  "rounded-md border border-border bg-surface outline-none transition-colors placeholder:text-muted focus:border-accent aria-[invalid=true]:border-danger disabled:opacity-60";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx("h-9 min-w-0 px-3 pointer-coarse:h-10", control, className)} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx("min-h-24 px-3 py-2", control, className)} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx("h-9 min-w-0 max-w-full px-2 pointer-coarse:h-10", control, className)} />;
}

export function Checkbox({
  label,
  hint,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label className={cx("flex items-start gap-2.5", className)}>
      <input type="checkbox" {...props} className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" />
      <span className="min-w-0 break-words">
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-60",
        // A larger invisible hit area for fingers.
        "pointer-coarse:after:absolute pointer-coarse:after:-inset-3",
        checked ? "bg-accent" : "bg-border",
      )}
    >
      <span
        className={cx(
          "absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-4.5" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

/** Free-form list of short values (tags, domains, origins). Enter or comma adds one. */
export function TagInput({
  value,
  onChange,
  placeholder,
  id,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  id?: string;
}) {
  const [draft, setDraft] = useState("");
  function add(raw: string) {
    const items = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length) onChange([...new Set([...value, ...items])]);
    setDraft("");
  }
  return (
    <div className={cx("flex min-h-9 flex-wrap items-center gap-1 px-1.5 py-1", control, "focus-within:border-accent")}>
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded bg-hover px-1.5 py-0.5 text-xs">
          {t}
          <button
            type="button"
            aria-label={`Remove ${t}`}
            className="text-muted hover:text-foreground pointer-coarse:-my-1 pointer-coarse:-mr-1.5 pointer-coarse:px-2.5 pointer-coarse:py-1.5 pointer-coarse:text-base pointer-coarse:leading-none"
            onClick={() => onChange(value.filter((v) => v !== t))}
          >
            ×
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        placeholder={value.length ? undefined : placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => draft && add(draft)}
        className="h-6 min-w-24 flex-1 bg-transparent px-1 outline-none placeholder:text-muted"
      />
    </div>
  );
}

/** A grid of checkboxes for picking several values from a known list. Phones get fewer columns. */
export function CheckboxGroup({
  options,
  value,
  onChange,
  columns = 2,
}: {
  options: { value: string; label: ReactNode; hint?: ReactNode }[];
  value: string[];
  onChange: (value: string[]) => void;
  columns?: number;
}) {
  return (
    <div
      className={cx(
        "grid gap-2 pointer-coarse:gap-y-3 sm:grid-cols-[repeat(var(--columns),minmax(0,1fr))]",
        columns > 2 ? "grid-cols-2" : "grid-cols-1",
      )}
      style={{ "--columns": columns } as CSSProperties}
    >
      {options.map((o) => (
        <Checkbox
          key={o.value}
          label={o.label}
          hint={o.hint}
          checked={value.includes(o.value)}
          onChange={(e) =>
            onChange(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))
          }
        />
      ))}
    </div>
  );
}

// Feedback

export function Alert({ children, tone = "danger" }: { children: ReactNode; tone?: "danger" | "info" | "warning" }) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx(
        "rounded-md border px-3 py-2",
        tone === "danger" && "border-danger/30 bg-danger/5 text-danger",
        tone === "info" && "border-accent/30 bg-accent-soft text-foreground",
        tone === "warning" && "border-amber-500/40 bg-amber-500/10 text-foreground",
      )}
    >
      {children}
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-muted">
      <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      {label}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning" | "danger";
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-hover text-muted",
        tone === "accent" && "bg-accent-soft text-accent",
        tone === "success" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        tone === "warning" && "bg-amber-500/10 text-amber-700 dark:text-amber-400",
        tone === "danger" && "bg-danger/10 text-danger",
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border px-4 py-12 sm:px-6 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// Layout

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
}) {
  return (
    <header className="mb-6">
      {back && <div className="mb-3">{back}</div>}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 break-words">
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>}
      </div>
    </header>
  );
}

export function Card({ title, description, children, actions, className }: {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("min-w-0 rounded-lg border border-border bg-surface", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3.5 sm:flex-nowrap sm:px-5">
          <div className="min-w-0 break-words">
            {title && <h2 className="font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

/**
 * A plain bordered table. Columns are given as headers; rows are children.
 * On phones each row stacks into a block, with every cell after the first
 * labelled by its column header (see .stack-table in globals.css).
 */
export function Table({ headers, children }: { headers: ReactNode[]; children: ReactNode }) {
  const labels = Object.fromEntries(
    headers.map((h, i) => [`--col-${i + 1}`, JSON.stringify(typeof h === "string" ? h : "")]),
  ) as CSSProperties;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table style={labels} className="stack-table w-full border-collapse text-left">
        <thead className="text-xs text-muted">
          <tr className="border-b border-border">
            {headers.map((h, i) => (
              <th key={i} scope="col" className="whitespace-nowrap px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-border [&>tr:last-child]:border-b-0 [&_td]:px-3 [&_td]:py-2.5">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T;
  onChange: (value: T) => void;
  tabs: { value: T; label: ReactNode; className?: string }[];
}) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            "shrink-0 whitespace-nowrap border-b-2 px-2.5 pb-2 pt-1 transition-colors pointer-coarse:py-2.5",
            t.className,
            value === t.value
              ? "border-accent font-medium text-foreground"
              : "border-transparent text-muted hover:text-foreground",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// Dialogs

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
    // Next.js keeps the previous page mounted but hidden (React <Activity>)
    // after a navigation. A modal left open there would stay in the top layer
    // and block the new page, so close it whenever effects are torn down.
    return () => {
      if (!el.open) return;
      // The close event this fires is ours, not the person's: don't report it.
      el.dataset.silentClose = "1";
      el.close();
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(e) => {
        const el = e.currentTarget;
        if (el.dataset.silentClose) {
          delete el.dataset.silentClose;
          return;
        }
        onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cx(
        "m-auto max-h-[85dvh] w-[calc(100%-2rem)] rounded-xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40",
        wide ? "max-w-2xl" : "max-w-md",
      )}
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="break-words px-4 pt-5 sm:px-5">
            <h2 id={titleId} className="text-base font-semibold">
              {title}
            </h2>
            {description && <p className="mt-1 text-muted">{description}</p>}
          </div>
          {children && <div className="overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">{children}</div>}
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/** Shows a secret that the API returns only once, with a copy button. */
export function SecretValue({ value, label = "Secret" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      <div className="flex gap-2">
        <code className="min-w-0 flex-1 break-all rounded-md border border-border bg-hover px-3 py-2 font-mono text-xs">
          {value}
        </code>
        <Button
          variant="secondary"
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}

export function KeyValue({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 sm:gap-x-6">
      {items.map(([k, v], i) => (
        <div key={i} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="min-w-0 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
