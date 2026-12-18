import { getSupabaseClient } from "./supabaseClient";
import type { RolePermissions } from "../features/auth-rbac/permissions";

export type LiveAuditLogRow = {
  id: string;
  action: string;
  entityType: string | null;
  actorUserId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

export type LiveRoleRow = {
  id: string;
  name: string;
  permissions: Partial<RolePermissions>;
};

export async function fetchAuditLogs(
  tenantId: string,
  limit = 100
): Promise<{ rows: LiveAuditLogRow[]; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { rows: [], error: "Supabase no configurado" };

  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, action, entity_type, actor_user_id, metadata, created_at")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return { rows: [], error: error.message };

  const rows: LiveAuditLogRow[] = (data ?? []).map((r: any) => ({
    id: r.id,
    action: r.action ?? "unknown",
    entityType: r.entity_type ?? null,
    actorUserId: r.actor_user_id ?? null,
    metadata: (r.metadata as Record<string, unknown>) ?? null,
    createdAt: r.created_at,
  }));

  return { rows, error: null };
}

export async function fetchTenantRoles(
  tenantId: string
): Promise<{ rows: LiveRoleRow[]; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { rows: [], error: "Supabase no configurado" };

  const { data, error } = await supabase
    .from("roles")
    .select("id, name, permissions")
    .eq("tenant_id", tenantId)
    .order("name", { ascending: true });

  if (error) return { rows: [], error: error.message };

  const rows: LiveRoleRow[] = (data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    permissions: (r.permissions as Partial<RolePermissions>) ?? {},
  }));

  return { rows, error: null };
}

export async function updateRolePermissions(params: {
  tenantId: string;
  roleId: string;
  roleName: string;
  permissions: RolePermissions;
  userId?: string | null;
}): Promise<{ error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase no configurado" };

  const { error: updError } = await supabase
    .from("roles")
    .update({ permissions: params.permissions })
    .eq("id", params.roleId)
    .eq("tenant_id", params.tenantId);

  if (updError) return { error: updError.message };

  await supabase.from("audit_logs").insert({
    tenant_id: params.tenantId,
    actor_user_id: params.userId ?? null,
    action: "role_permissions_updated",
    entity_type: "role",
    metadata: {
      role_id: params.roleId,
      role_name: params.roleName,
    },
  });

  return { error: null };
}