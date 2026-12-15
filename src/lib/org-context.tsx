"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useMembers, useMe, useRoles } from "./api/hooks";
import type { Me, Member, OrganizationSummary, Role } from "./api/types";

interface OrgContextValue {
  orgId: string;
  org: OrganizationSummary | undefined;
  me: Me | undefined;
  members: Member[] | undefined;
  roles: Role[] | undefined;
  /**
   * The signed-in user's permissions in this organization, or null when they
   * can't be worked out: listing roles needs roles.manage or users.manage,
   * so for most agents the API itself is the only judge.
   */
  permissions: Set<string> | null;
  /** True if the user has the permission, or if that can't be known. */
  can: (permission: string) => boolean;
  /** True only if the user is known to be able to manage the organization. */
  isAdmin: boolean;
}

const OrgContext = createContext<OrgContextValue | null>(null);

export function OrgProvider({ orgId, children }: { orgId: string; children: ReactNode }) {
  const me = useMe().data;
  const members = useMembers(orgId).data;
  const roles = useRoles(orgId).data;

  const value = useMemo<OrgContextValue>(() => {
    let permissions: Set<string> | null = null;
    if (me && members && roles) {
      const mine = members.find((m) => m.user_id === me.user.id);
      permissions = new Set(
        (mine?.roles ?? []).flatMap((r) => roles.find((role) => role.id === r.role_id)?.permissions ?? []),
      );
    }
    const has = (p: string) => !permissions || permissions.has("admin") || permissions.has(p);
    return {
      orgId,
      org: me?.user.organizations.find((o) => o.id === orgId),
      me,
      members,
      roles,
      permissions,
      can: has,
      isAdmin: Boolean(permissions && (permissions.has("admin") || permissions.has("organization.manage"))),
    };
  }, [orgId, me, members, roles]);

  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>;
}

export function useOrg() {
  const value = useContext(OrgContext);
  if (!value) throw new Error("useOrg must be used inside an organization page");
  return value;
}

/** Display name for a user ID, from the member list. */
export function useMemberName() {
  const { members } = useOrg();
  return (userId: string | null | undefined) =>
    userId ? (members?.find((m) => m.user_id === userId)?.display_name ?? "Former member") : null;
}
