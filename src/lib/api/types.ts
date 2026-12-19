// Response shapes, mirroring the Rust structs the backend serializes. The
// OpenAPI document leaves most response bodies untyped, so these are kept by
// hand. Source files are noted where it helps find them.

export type Uuid = string;
export type Timestamp = string;

export interface Page<T> {
  data: T[];
  next_cursor: string | null;
}

// identity/accounts.rs, routes/me.rs

export interface OrganizationSummary {
  id: Uuid;
  slug: string;
  name: string;
}

export interface Profile {
  id: Uuid;
  email: string;
  email_verified: boolean;
  display_name: string;
  has_password: boolean;
  mfa_enabled: boolean;
  organizations: OrganizationSummary[];
}

export interface Me {
  user: Profile;
  session: {
    id: Uuid;
    method: "password" | "sso" | "social";
    mfa_verified: boolean;
    expires_at: Timestamp;
  };
}

export type SignInResult =
  | { status: "signed_in"; user_id: Uuid }
  | { status: "mfa_required"; challenge: string };

export interface SessionInfo {
  id: Uuid;
  method: string;
  created_at: Timestamp;
  last_seen_at: Timestamp;
  ip_address: string | null;
  user_agent: string | null;
  current: boolean;
}

export interface Passkey {
  id: Uuid;
  label: string;
  created_at: Timestamp;
  last_used_at: Timestamp | null;
}

export interface TotpEnrollment {
  factor_id: Uuid;
  secret: string;
  otpauth_uri: string;
}

export interface PasskeyCeremony {
  ceremony_id: Uuid;
  // WebAuthn options as JSON: { publicKey: {...} } with base64url fields.
  options: { publicKey: Record<string, unknown> };
}

// identity/orgs.rs

export interface Organization {
  id: Uuid;
  name: string;
  slug: string;
  require_mfa: boolean;
  created_at: Timestamp;
  deleted_at: Timestamp | null;
  purge_after: Timestamp | null;
}

export interface Workspace {
  id: Uuid;
  name: string;
  slug: string;
  portal_enabled: boolean;
  created_at: Timestamp;
  deleted_at: Timestamp | null;
  purge_after: Timestamp | null;
}

export interface MemberRole {
  role_id: Uuid;
  role_name: string;
  workspace_id: Uuid | null;
}

export interface Member {
  membership_id: Uuid;
  user_id: Uuid;
  email: string;
  display_name: string;
  status: "active" | "suspended" | string;
  created_at: Timestamp;
  roles: MemberRole[];
}

export interface Role {
  id: Uuid;
  key: string;
  name: string;
  is_builtin: boolean;
  permissions: string[];
}

export interface Invitation {
  id: Uuid;
  email: string;
  role_id: Uuid;
  workspace_id: Uuid | null;
  created_at: Timestamp;
  expires_at: Timestamp;
}

export interface SsoConnection {
  id: Uuid;
  name: string;
  protocol: "oidc" | "saml";
  issuer_url: string | null;
  client_id: string | null;
  email_domains: string[];
  enabled: boolean;
  enforced: boolean;
  jit_provisioning: boolean;
  default_role_id: Uuid | null;
  created_at: Timestamp;
  saml: { entity_id: string; acs_url: string } | null;
}

export interface ApiCredential {
  id: Uuid;
  name: string;
  token_prefix: string;
  permissions: string[];
  created_by: Uuid | null;
  created_at: Timestamp;
  last_used_at: Timestamp | null;
  expires_at: Timestamp | null;
  revoked_at: Timestamp | null;
}

// cases/

export type StatusCategory = "new" | "open" | "pending" | "resolved" | "closed";

export interface CaseStatus {
  id: Uuid;
  key: string;
  label: string;
  category: StatusCategory;
  position: number;
  is_default: boolean;
}

export interface CasePriority {
  id: Uuid;
  key: string;
  label: string;
  rank: number;
  is_default: boolean;
}

export interface CaseSettings {
  statuses: CaseStatus[];
  priorities: CasePriority[];
}

export interface Case {
  id: Uuid;
  workspace_id: Uuid;
  number: number;
  subject: string;
  description: string;
  status_id: Uuid;
  status: string;
  status_category: StatusCategory;
  priority_id: Uuid;
  priority: string;
  category: string | null;
  tags: string[];
  requester_contact_id: Uuid;
  team_id: Uuid | null;
  assignee_user_id: Uuid | null;
  source_channel: string;
  first_response_at: Timestamp | null;
  resolved_at: Timestamp | null;
  closed_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
  custom_fields: Record<string, unknown>;
  first_response_due_at: Timestamp | null;
  resolution_due_at: Timestamp | null;
  sla_breached_at: Timestamp | null;
  channel_id: Uuid | null;
  requester_unverified: boolean;
}

export interface Message {
  id: Uuid;
  visibility: "public" | "internal";
  author_kind: string;
  author_user_id: Uuid | null;
  author_contact_id: Uuid | null;
  author_name: string | null;
  body: string;
  body_format: "text" | "markdown";
  source_channel: string;
  created_at: Timestamp;
  attachment_ids: Uuid[];
}

export interface Attachment {
  id: Uuid;
  case_id: Uuid;
  message_id: Uuid | null;
  file_name: string;
  content_type: string;
  size_bytes: number;
  created_at: Timestamp;
}

export interface HistoryEntry {
  id: Uuid;
  kind: string;
  actor_kind: string;
  actor_id: Uuid | null;
  data: Record<string, unknown>;
  occurred_at: Timestamp;
}

export interface CaseLink {
  linked_case_id: Uuid;
  kind: "related" | "duplicate_of";
  created_at: Timestamp;
}

export interface Contact {
  id: Uuid;
  email: string | null;
  display_name: string;
  user_id: Uuid | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface CustomField {
  id: Uuid;
  key: string;
  label: string;
  field_type: "text" | "number" | "boolean" | "date" | "select";
  options: string[];
  required: boolean;
  position: number;
  archived_at: Timestamp | null;
}

export interface SlaPolicy {
  id: Uuid;
  workspace_id: Uuid | null;
  priority_id: Uuid;
  first_response_minutes: number | null;
  resolution_minutes: number | null;
}

export interface CaseFilterValue {
  workspace_id?: string;
  status?: string[];
  status_category?: string;
  priority?: string[];
  team_id?: string;
  assignee_user_id?: string;
  unassigned?: boolean;
  tags?: string[];
  requester_contact_id?: string;
  created_after?: string;
  created_before?: string;
  q?: string;
  sla_breached?: boolean;
  channel_id?: string;
}

export interface SavedView {
  id: Uuid;
  user_id: Uuid;
  name: string;
  /** Stored as sent: list filters are comma-separated strings. */
  filter: Record<string, string | boolean>;
  shared: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface PortalCase {
  id: Uuid;
  org_id: Uuid;
  organization: string;
  number: number;
  subject: string;
  description: string;
  status: string;
  status_category: StatusCategory;
  created_at: Timestamp;
  updated_at: Timestamp;
}

// routing/

export interface Department {
  id: Uuid;
  name: string;
  created_at: Timestamp;
}

export interface Team {
  id: Uuid;
  workspace_id: Uuid;
  department_id: Uuid | null;
  name: string;
  archived_at: Timestamp | null;
  created_at: Timestamp;
  member_user_ids: Uuid[];
}

export interface QueueCriteria {
  statuses?: string[];
  priorities?: string[];
  team_id?: Uuid | null;
  unassigned?: boolean | null;
  tags?: string[];
}

export interface Queue {
  id: Uuid;
  workspace_id: Uuid;
  team_id: Uuid | null;
  name: string;
  criteria: QueueCriteria;
  position: number;
  created_at: Timestamp;
}

// channels/

export interface Channel {
  id: Uuid;
  workspace_id: Uuid;
  kind: "email" | "chat" | "social";
  name: string;
  address: string | null;
  allowed_origins: string[];
  enabled: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface MailDomain {
  id: Uuid;
  domain: string;
  verified: boolean;
  verified_at: Timestamp | null;
  last_checked_at: Timestamp | null;
  created_at: Timestamp;
  dns_record: { name: string; type: string; value: string };
}

// knowledge/

export interface KbCategory {
  id: Uuid;
  name: string;
  position: number;
  created_at: Timestamp;
}

export interface Article {
  id: Uuid;
  category_id: Uuid | null;
  title: string;
  slug: string;
  body: string;
  visibility: "public" | "internal";
  state: "draft" | "published" | "archived";
  author_id: Uuid | null;
  updated_by: Uuid | null;
  published_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface PublicArticle {
  id: Uuid;
  category_id: Uuid | null;
  title: string;
  slug: string;
  body: string;
  published_at: Timestamp | null;
  updated_at: Timestamp;
}

// integrations/, plugins/, ai/

export interface Webhook {
  id: Uuid;
  url: string;
  description: string;
  events: string[];
  enabled: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface WebhookDelivery {
  id: Uuid;
  event_id: Uuid;
  event_kind: string;
  status: string;
  attempts: number;
  response_status: number | null;
  last_error: string | null;
  created_at: Timestamp;
  delivered_at: Timestamp | null;
}

export interface PluginInput {
  key: string;
  label: string;
  type: "text" | "number" | "boolean";
  required: boolean;
}

export interface PluginManifest {
  key: string;
  name: string;
  version: string;
  permissions: string[];
  events: string[];
  actions: { key: string; name: string; inputs: PluginInput[] }[];
}

export interface PluginInstall {
  id: Uuid;
  kind: "builtin" | "webhook";
  plugin_key: string;
  name: string;
  base_url: string | null;
  manifest: PluginManifest;
  permissions: string[];
  enabled: boolean;
  created_at: Timestamp;
}

export interface AiSettings {
  enabled: boolean;
  provider: "openai" | "openai_compatible" | string;
  model: string;
  base_url: string | null;
  has_api_key: boolean;
  features: string[];
  include_internal_notes: boolean;
  /** False when AI assist is turned off for the whole install. */
  available: boolean;
}

export interface AiSuggestion {
  task: "summary" | "reply_draft";
  text: string;
  model: string;
}

// workflows/

export type Trigger =
  | "case_created"
  | "case_updated"
  | "case_status_changed"
  | "case_assigned"
  | "case_message_added"
  | "case_sla_breached";

export type ConditionField =
  | "status"
  | "status_category"
  | "priority"
  | "source_channel"
  | "team_id"
  | "assignee_user_id"
  | "tags"
  | "subject"
  | "category";

export type ConditionOp = "eq" | "neq" | "in" | "contains" | "is_empty" | "is_not_empty";

export interface Condition {
  field: ConditionField;
  op: ConditionOp;
  value?: unknown;
}

export type WorkflowAction =
  | { type: "set_status"; status: string }
  | { type: "set_priority"; priority: string }
  | { type: "add_tags"; tags: string[] }
  | { type: "remove_tags"; tags: string[] }
  | { type: "assign_team"; team_id: Uuid | null }
  | { type: "assign_user"; user_id: Uuid | null }
  | { type: "add_note"; body: string }
  | { type: "plugin"; install_id: Uuid; action: string; input: Record<string, unknown> };

export interface WorkflowDefinition {
  trigger: Trigger;
  conditions: Condition[];
  actions: WorkflowAction[];
}

export interface Workflow {
  id: Uuid;
  workspace_id: Uuid | null;
  name: string;
  enabled: boolean;
  published_version_id: Uuid | null;
  latest_version: number;
  definition: WorkflowDefinition;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface WorkflowRun {
  id: Uuid;
  version_id: Uuid;
  event_id: Uuid;
  case_id: Uuid | null;
  status: string;
  steps: unknown;
  error: string | null;
  created_at: Timestamp;
}

// audit/, platform/jobs.rs, exports/, reporting/

export interface AuditEntry {
  id: Uuid;
  actor_kind: string;
  actor_id: Uuid | null;
  action: string;
  target_type: string | null;
  target_id: Uuid | null;
  metadata: Record<string, unknown>;
  occurred_at: Timestamp;
}

export interface Job {
  id: Uuid;
  org_id: Uuid | null;
  kind: string;
  state: "queued" | "running" | "succeeded" | "dead" | string;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  run_at: Timestamp;
  created_at: Timestamp;
  finished_at: Timestamp | null;
}

export interface Export {
  id: Uuid;
  kind: string;
  contact_id: Uuid | null;
  requested_by: Uuid | null;
  status: string;
  size_bytes: number | null;
  error: string | null;
  created_at: Timestamp;
  completed_at: Timestamp | null;
  expires_at: Timestamp | null;
}

export interface Bucket {
  key: string | null;
  count: number;
}

export interface ReportSummary {
  period: { from: Timestamp; to: Timestamp; workspace_id: Uuid | null };
  created: number;
  resolved: number;
  open_by_status: Bucket[];
  open_by_priority: Bucket[];
  open_by_team: Bucket[];
  open_by_assignee: Bucket[];
  resolution_hours: { average: number | null; median: number | null };
  first_response_hours: { average: number | null; median: number | null };
  daily: { day: Timestamp; created: number; resolved: number }[];
  workflow_runs: Bucket[];
  definitions: Record<string, string>;
}

export const WEBHOOK_EVENTS = [
  "case.created",
  "case.updated",
  "case.status_changed",
  "case.assigned",
  "case.message_added",
  "case.deleted",
  "case.sla_breached",
  "contact.created",
  "article.published",
] as const;

export const CHANNEL_LABELS: Record<string, string> = {
  web: "Web",
  email: "Email",
  chat: "Chat",
  api: "API",
  social: "Social",
};
