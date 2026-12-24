"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Select, cx } from "@/components/ui";
import { useOrg } from "@/lib/org-context";

export const SECTIONS: { title: string; items: { slug: string; label: string; permission?: string }[] }[] = [
  {
    title: "Organization",
    items: [
      { slug: "", label: "General", permission: "organization.manage" },
      { slug: "workspaces", label: "Workspaces", permission: "workspaces.manage" },
    ],
  },
  {
    title: "People",
    items: [
      { slug: "members", label: "Members", permission: "users.manage" },
      { slug: "roles", label: "Roles", permission: "roles.manage" },
      { slug: "teams", label: "Teams", permission: "teams.manage" },
      { slug: "departments", label: "Departments", permission: "teams.manage" },
    ],
  },
  {
    title: "Cases",
    items: [
      { slug: "case-fields", label: "Statuses & priorities", permission: "organization.manage" },
      { slug: "custom-fields", label: "Custom fields", permission: "organization.manage" },
      { slug: "sla", label: "SLA policies", permission: "organization.manage" },
      { slug: "queues", label: "Queues", permission: "teams.manage" },
    ],
  },
  {
    title: "Channels",
    items: [
      { slug: "channels", label: "Channels", permission: "workspaces.manage" },
      { slug: "mail-domains", label: "Email domains", permission: "organization.manage" },
    ],
  },
  {
    title: "Automation",
    items: [
      { slug: "workflows", label: "Workflows", permission: "workflows.manage" },
      { slug: "webhooks", label: "Webhooks", permission: "webhooks.manage" },
      { slug: "plugins", label: "Plugins", permission: "plugins.manage" },
      { slug: "ai", label: "AI assist", permission: "organization.manage" },
    ],
  },
  {
    title: "Security & data",
    items: [
      { slug: "sso", label: "Single sign-on", permission: "security.manage" },
      { slug: "api-keys", label: "API keys", permission: "api_credentials.manage" },
      { slug: "audit", label: "Audit log", permission: "audit.view" },
      { slug: "exports", label: "Data exports", permission: "data.export" },
      { slug: "jobs", label: "Background jobs", permission: "organization.manage" },
    ],
  },
];

export function SettingsNav() {
  const { orgId, can } = useOrg();
  const pathname = usePathname();
  const router = useRouter();
  const base = `/orgs/${orgId}/settings`;
  const sections = SECTIONS.map((section) => ({
    title: section.title,
    items: section.items
      .filter((i) => !i.permission || can(i.permission))
      .map((i) => {
        const href = i.slug ? `${base}/${i.slug}` : base;
        return { ...i, href, active: i.slug ? pathname.startsWith(href) : pathname === base };
      }),
  })).filter((section) => section.items.length > 0);
  const current = sections.flatMap((section) => section.items).find((i) => i.active);

  return (
    <>
      {/* Small screens: the whole list would push the page down, so use a picker. */}
      <div className="px-4 pt-4 sm:px-6 lg:hidden">
        <Select
          aria-label="Settings section"
          value={current?.href ?? ""}
          onChange={(e) => router.push(e.target.value)}
          className="w-full font-medium"
        >
          {!current && <option value="">Settings</option>}
          {sections.map((section) => (
            <optgroup key={section.title} label={section.title}>
              {section.items.map((item) => (
                <option key={item.slug} value={item.href}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>
      <nav aria-label="Settings" className="sticky top-0 hidden h-dvh w-52 shrink-0 overflow-y-auto border-r border-border px-3 py-5 lg:block">
        <p className="mb-3 px-2.5 text-base font-semibold tracking-tight">Settings</p>
        {sections.map((section) => (
          <div key={section.title} className="mb-4">
            <p className="mb-1 px-2.5 text-xs font-medium text-muted">{section.title}</p>
            {section.items.map((item) => (
              <Link
                key={item.slug}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cx(
                  "block rounded-md px-2.5 py-1.5 pointer-coarse:py-2.5",
                  item.active ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-hover hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </>
  );
}
