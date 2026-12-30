---
title: 'Authorization Architecture: RBAC, ABAC, and Multi-Tenant Isolation'
date: '2026-12-30'
parent: null
order: 8
author: 'Rafiul Refat'
category: 'security'
section: 'Security'
tags: ['security', 'authorization', 'rbac', 'abac', 'multi-tenant', 'postgresql']
---

Design clean, bug-free authorization in web applications by comparing RBAC, ABAC, and ReBAC, centralizing permission checks, and enforcing multi-tenant Row-Level Security (RLS).

## Authentication vs. Authorization

- **Authentication (`401 Unauthorized`)**: Proves *who* the caller is (Passkeys, OIDC, session cookie, API key).
- **Authorization (`403 Forbidden`)**: Decides *whether* that authenticated caller is allowed to perform `action` on `resource`.

Broken Access Control consistently ranks **#1 on the OWASP Top 10** because authorization checks are often scattered inconsistently across route handlers instead of enforced centrally.

## Comparing Authorization Models

| Model | How Decisions Work | Best For | Example Rule |
| --- | --- | --- | --- |
| **RBAC** *(Role-Based)* | Users hold roles (`admin`, `editor`, `viewer`); roles map to permissions | Most B2B SaaS workspaces & admin panels | `editor` can `article:publish` |
| **ABAC** *(Attribute-Based)* | Policies evaluate attributes of user, resource, action, and context | Ownership, status, region, or plan-tier rules | Allow `edit` if `doc.authorId === user.id && doc.status !== "locked"` |
| **ReBAC** *(Relationship-Based)* | Permissions traverse an entity graph (Google Zanzibar / SpiceDB / OpenFGA) | Shared folders, Google Docs-style nested sharing | User can view `file` if member of `team` that owns parent `folder` |

In practice, most production apps use **RBAC + lightweight ABAC** (role permissions plus resource ownership and tenant checks).

## Centralize Permission Checks—Check Permissions, Not Role Names

Scattering `if (user.role === "admin" || user.role === "owner")` across 40 endpoints guarantees security drift the day you add a `billing_admin` role. Map roles to **granular capabilities** in one dedicated policy module:

```ts
type Role = "owner" | "admin" | "member" | "viewer";
type Permission = "project:read" | "project:write" | "project:delete" | "billing:manage";

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set(["project:read", "project:write", "project:delete", "billing:manage"]),
  admin: new Set(["project:read", "project:write", "project:delete"]),
  member: new Set(["project:read", "project:write"]),
  viewer: new Set(["project:read"]),
};

export function canAccessProject(
  actor: { userId: string; orgId: string; role: Role },
  project: { orgId: string; ownerId: string; archived: boolean },
  permission: Permission
): boolean {
  // 1. Strict tenant boundary first (fail closed)
  if (actor.orgId !== project.orgId) return false;

  // 2. Role capability check
  if (!ROLE_PERMISSIONS[actor.role].has(permission)) return false;

  // 3. Attribute-based rule: archived projects are read-only
  if (permission === "project:write" && project.archived) return false;

  return true;
}
```

## Multi-Tenant Isolation with PostgreSQL Row-Level Security (RLS)

In multi-tenant SaaS apps, forgetting a single `AND organization_id = $1` clause in one SQL query leaks another customer's private data. **PostgreSQL Row-Level Security (RLS)** acts as a database-enforced safety net:

```sql
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON projects
  USING (organization_id = current_setting('app.current_org_id', true)::bigint);
```

Inside each request transaction, run `SET LOCAL app.current_org_id = '42';`—even if an application query forgets the `WHERE organization_id` filter, PostgreSQL automatically hides every other tenant's rows! (Note: ensure your application connects as a non-superuser role without `BYPASSRLS`.)

## Five Authorization Security Rules

1. **Default Deny (Fail Closed)**: If a permission is unknown or a policy returns `undefined`, deny access.
2. **Never trust client-supplied `orgId` or `role` fields**: Derive tenant membership and role from your server-side database or verified session on every request.
3. **Authorize in the Service / Data Layer, not just the UI**: Hiding a "Delete" button in React is UX convenience, not security.
4. **Return `404 Not Found` (not `403`)** when a caller probes a resource ID belonging to another tenant so attackers cannot enumerate valid IDs.
5. **Write automated authorization tests** verifying that a `viewer` and a user from Tenant B both get rejected on every mutating and private read endpoint.
