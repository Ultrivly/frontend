"use client";

import Link from "next/link";
import { useState } from "react";
import { useAction } from "@/components/feedback";
import { Alert, Button, Card, Checkbox, CheckboxGroup, Field, Input, PageHeader, Select } from "@/components/ui";
import { http, org } from "@/lib/api/client";
import { useApi } from "@/lib/api/hooks";
import type { AiSettings } from "@/lib/api/types";
import { useOrg } from "@/lib/org-context";
import { Loadable } from "../shared";

export function AiSettingsPage() {
  const { orgId } = useOrg();
  const ai = useApi<AiSettings>(`${org(orgId)}/ai`, "ai");
  return (
    <>
      <PageHeader title="AI assist" description="Let agents summarize cases and draft replies with a language model you choose. Agents always review before anything is sent." />
      <Loadable error={ai.error} loading={!ai.data}>
        {ai.data && !ai.data.available && <Alert tone="info">AI assist is turned off on this install. Ask your administrator to set ULTRIVLY_AI_ENABLED=true if you need it.</Alert>}
        {ai.data?.available && <AiForm key={JSON.stringify(ai.data)} s={ai.data} onSaved={(s) => ai.mutate(s, { revalidate: false })} />}
      </Loadable>
    </>
  );
}

function AiForm({ s, onSaved }: { s: AiSettings; onSaved: (s: AiSettings) => void }) {
  const { orgId } = useOrg();
  const [enabled, setEnabled] = useState(s.enabled);
  const [provider, setProvider] = useState(s.provider || "openai");
  const [model, setModel] = useState(s.model);
  const [baseUrl, setBaseUrl] = useState(s.base_url ?? "");
  const [apiKey, setApiKey] = useState("");
  const [features, setFeatures] = useState<string[]>(s.features);
  const [internal, setInternal] = useState(s.include_internal_notes);
  const { busy, run } = useAction();
  return (
    <Card>
      <form className="flex max-w-lg flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run(async () => {
        const r = await http.put<{ ai: AiSettings }>(`${org(orgId)}/ai`, {
          enabled, provider, model: model.trim(), base_url: provider === "openai_compatible" ? baseUrl.trim() || null : null,
          api_key: apiKey || undefined, features, include_internal_notes: internal,
        });
        setApiKey("");
        onSaved(r.ai);
      }, "AI settings saved"); }}>
        <Checkbox label="Turn on AI assist" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        <Field label="Provider">
          <Select value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="openai">OpenAI</option>
            <option value="openai_compatible">OpenAI-compatible API (self-hosted or other vendor)</option>
          </Select>
        </Field>
        {provider === "openai_compatible" && <Field label="Base URL" hint="For example https://llm.internal.example.com/v1"><Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} /></Field>}
        <Field label="Model"><Input value={model} onChange={(e) => setModel(e.target.value)} required /></Field>
        <Field label="API key" hint={s.has_api_key ? "A key is saved. Leave empty to keep it." : "Stored encrypted. Never shown again."}>
          <Input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} autoComplete="off" placeholder={s.has_api_key ? "••••••••" : ""} />
        </Field>
        <div>
          <p className="mb-2 font-medium">Features</p>
          <CheckboxGroup options={[{ value: "summary", label: "Case summaries" }, { value: "reply_draft", label: "Reply drafts" }]} value={features} onChange={setFeatures} />
        </div>
        <Checkbox label="Include internal notes" hint="Send internal notes to the model too. Off means only the public conversation is shared." checked={internal} onChange={(e) => setInternal(e.target.checked)} />
        <Alert tone="info">Case content is sent to the provider you configure. Check its data retention and training policies before turning this on, and see the <Link href="/legal/ai" target="_blank" className="text-accent hover:underline">AI Use Policy</Link> for what is sent and your responsibilities.</Alert>
        <div><Button type="submit" disabled={busy}>Save</Button></div>
      </form>
    </Card>
  );
}
