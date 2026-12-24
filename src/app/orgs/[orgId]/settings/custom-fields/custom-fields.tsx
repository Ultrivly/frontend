"use client";

import { useState } from "react";
import { useCustomFields } from "@/components/cases/fields";
import { useAction } from "@/components/feedback";
import { Badge, Button, Checkbox, Dialog, Field, Input, PageHeader, Select, TagInput, Table } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import type { CustomField } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable, RowActions } from "../shared";

const TYPES = { text: "Text", number: "Number", boolean: "Yes / no", date: "Date", select: "Dropdown" } as const;

export function CustomFields() {
  const fields = useCustomFields();
  const [editing, setEditing] = useState<CustomField | "new" | null>(null);
  const sorted = [...(fields.data ?? [])].sort((a, b) => a.position - b.position);
  return (
    <>
      <PageHeader title="Custom fields" description="Extra details to record on every case. Archived fields keep their values but are hidden from forms." actions={<Button onClick={() => setEditing("new")}>Add field</Button>} />
      <Loadable error={fields.error} loading={!fields.data}>
        <Table headers={["Field", "Key", "Type", "Required", ""]}>
          {sorted.map((f) => (
            <tr key={f.id}>
              <td className="font-medium">{f.label} {f.archived_at && <Badge>Archived</Badge>}</td>
              <td><code className="font-mono text-xs">{f.key}</code></td>
              <td className="text-muted">{TYPES[f.field_type]}{f.field_type === "select" && `: ${f.options.join(", ")}`}</td>
              <td className="text-muted">{f.required ? "Yes" : "No"}</td>
              <td><RowActions><Button size="sm" variant="ghost" onClick={() => setEditing(f)}>Edit</Button></RowActions></td>
            </tr>
          ))}
          {sorted.length === 0 && <tr><td colSpan={5} className="text-muted">No custom fields yet.</td></tr>}
        </Table>
      </Loadable>
      {editing && <FieldDialog field={editing === "new" ? undefined : editing} nextPosition={sorted.length} onClose={() => setEditing(null)} onSaved={() => fields.mutate()} />}
    </>
  );
}

function FieldDialog({ field, nextPosition, onClose, onSaved }: { field?: CustomField; nextPosition: number; onClose: () => void; onSaved: () => void }) {
  const { orgId } = useOrg();
  const [label, setLabel] = useState(field?.label ?? "");
  const [key, setKey] = useState(field?.key ?? "");
  const [type, setType] = useState<CustomField["field_type"]>(field?.field_type ?? "text");
  const [options, setOptions] = useState<string[]>(field?.options ?? []);
  const [required, setRequired] = useState(field?.required ?? false);
  const [position, setPosition] = useState(field?.position ?? nextPosition);
  const [archived, setArchived] = useState(Boolean(field?.archived_at));
  const { busy, run } = useAction();
  return (
    <Dialog open onClose={onClose} title={field ? "Edit field" : "Add field"} footer={<>
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button disabled={busy || !label.trim() || !key || (type === "select" && options.length === 0)} onClick={() => run(async () => {
        const body = { label: label.trim(), key, field_type: type, options: type === "select" ? options : [], required, position, archived };
        if (field) await http.patch(`${org(orgId)}/custom-fields/${field.id}`, body);
        else await http.post(`${org(orgId)}/custom-fields`, body);
        onSaved(); onClose();
      }, "Field saved")}>Save</Button>
    </>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Label"><Input value={label} onChange={(e) => { setLabel(e.target.value); if (!field) setKey(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")); }} autoFocus /></Field>
        <Field label="Key" hint="Can’t be changed later."><Input value={key} onChange={(e) => setKey(e.target.value)} disabled={Boolean(field)} /></Field>
        <Field label="Type">
          <Select value={type} onChange={(e) => setType(e.target.value as CustomField["field_type"])} disabled={Boolean(field)}>
            {Object.entries(TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Order"><Input type="number" value={position} onChange={(e) => setPosition(Number(e.target.value))} /></Field>
        {type === "select" && <Field label="Options" className="sm:col-span-2"><TagInput value={options} onChange={setOptions} placeholder="Type an option and press Enter" /></Field>}
        <Checkbox className="sm:col-span-2" label="Required" checked={required} onChange={(e) => setRequired(e.target.checked)} />
        {field && <Checkbox className="sm:col-span-2" label="Archived" hint="Hide it from case forms." checked={archived} onChange={(e) => setArchived(e.target.checked)} />}
      </div>
    </Dialog>
  );
}
