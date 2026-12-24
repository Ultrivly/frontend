"use client";

import { useEffect, useState } from "react";
import { Checkbox, Field, Input, Select } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi } from "@/lib/api/hooks";
import type { Contact, CustomField, Page } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";

export function useCustomFields() {
  const { orgId } = useOrg();
  return useApi<CustomField[]>(`${org(orgId)}/custom-fields`, "custom_fields");
}

/** Inputs for the organization's active custom fields. */
export function CustomFieldInputs({
  fields,
  value,
  onChange,
}: {
  fields: CustomField[];
  value: Record<string, unknown>;
  onChange: (value: Record<string, unknown>) => void;
}) {
  const active = fields.filter((f) => !f.archived_at).sort((a, b) => a.position - b.position);
  const set = (key: string, v: unknown) => {
    const next = { ...value };
    if (v === "" || v === undefined || v === null) delete next[key];
    else next[key] = v;
    onChange(next);
  };
  return (
    <>
      {active.map((f) => {
        const label = f.required ? `${f.label} *` : f.label;
        const v = value[f.key];
        switch (f.field_type) {
          case "boolean":
            return <Checkbox key={f.id} label={label} checked={v === true} onChange={(e) => set(f.key, e.target.checked)} />;
          case "select":
            return (
              <Field key={f.id} label={label}>
                <Select value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} required={f.required}>
                  <option value="">—</option>
                  {f.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </Field>
            );
          case "number":
            return (
              <Field key={f.id} label={label}>
                <Input
                  type="number"
                  value={v === undefined ? "" : String(v)}
                  onChange={(e) => set(f.key, e.target.value === "" ? undefined : Number(e.target.value))}
                  required={f.required}
                />
              </Field>
            );
          case "date":
            return (
              <Field key={f.id} label={label}>
                <Input type="date" value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} required={f.required} />
              </Field>
            );
          default:
            return (
              <Field key={f.id} label={label}>
                <Input value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} required={f.required} />
              </Field>
            );
        }
      })}
    </>
  );
}

export type RequesterValue = { contact: Contact } | { email: string; name: string };

/** Pick an existing contact by search, or enter a new requester's email. */
export function RequesterPicker({ value, onChange }: { value: RequesterValue | null; onChange: (v: RequesterValue | null) => void }) {
  const { orgId } = useOrg();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Contact[]>([]);
  const [newName, setNewName] = useState("");

  const searching = query.trim().length >= 2;
  useEffect(() => {
    if (!searching) return;
    const timer = setTimeout(async () => {
      try {
        const page = await http.get<Page<Contact>>(`${org(orgId)}/contacts`, { q: query.trim(), limit: 8 });
        setResults(page.data);
      } catch {
        setResults([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, searching, orgId]);
  const shown = searching ? results : [];

  if (value && "contact" in value) {
    return (
      <div className="flex h-9 items-center justify-between gap-3 pointer-coarse:h-10 rounded-md border border-border bg-surface px-3">
        <span className="min-w-0 truncate">
          {value.contact.display_name} <span className="text-muted">{value.contact.email}</span>
        </span>
        <button type="button" className="text-muted hover:text-foreground" onClick={() => onChange(null)}>
          Change
        </button>
      </div>
    );
  }

  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(query.trim());
  return (
    <div className="flex flex-col gap-2">
      <Input
        placeholder="Search contacts, or type a new email address"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          const email = e.target.value.trim();
          onChange(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { email, name: newName } : null);
        }}
      />
      {shown.length > 0 && (
        <ul className="overflow-hidden rounded-md border border-border bg-surface">
          {shown.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="flex w-full justify-between gap-3 px-3 py-2 text-left hover:bg-hover"
                onClick={() => {
                  onChange({ contact: c });
                  setQuery("");
                  setResults([]);
                }}
              >
                <span className="truncate">{c.display_name}</span>
                <span className="truncate text-muted">{c.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {looksLikeEmail && !shown.some((r) => r.email === query.trim()) && (
        <Input
          placeholder="Name for the new contact (optional)"
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            onChange({ email: query.trim(), name: e.target.value });
          }}
        />
      )}
    </div>
  );
}
