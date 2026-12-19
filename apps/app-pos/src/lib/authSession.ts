import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseClient } from "./supabaseClient";

export type ActiveMembership = {
  id: string;
  tenant_id: string;
  user_id: string;
  role_id: string;
  default_branch_id: string | null;
  is_active: boolean;
  tenant_name: string | null;
  branch_name: string | null;
};

export async function signInWithEmail(email: string, password: string) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      data: null,
      error: new Error("Supabase no está configurado en .env.local"),
    };
  }

  return supabase.auth.signInWithPassword({ email, password });
}

export async function signOutSession() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: null };
  }

  return supabase.auth.signOut();
}

export async function getCurrentSessionAndUser(): Promise<{
  session: Session | null;
  user: User | null;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { session: null, user: null };
  }

  const { data } = await supabase.auth.getSession();
  const session = data.session ?? null;
  return { session, user: session?.user ?? null };
}

/**
 * Consulta la membresía activa del usuario autenticado en tenant_members.
 * Gracias a RLS (is_tenant_member), solo devolverá filas si auth.uid() coincide
 * con user_id y is_active = true.
 */
export async function getActiveMembership(
  userId: string
): Promise<{ membership: ActiveMembership | null; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { membership: null, error: "Supabase no configurado" };
  }

  const { data, error } = await supabase
    .from("tenant_members")
    .select(
      `
      id,
      tenant_id,
      user_id,
      role_id,
      default_branch_id,
      is_active,
      tenants ( trade_name ),
      branches ( name )
    `
    )
    .eq("user_id", userId)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (error) {
    return { membership: null, error: error.message };
  }

  if (!data) {
    return {
      membership: null,
      error: "El usuario no tiene una membresía activa en tenant_members",
    };
  }

  const tenantObj = Array.isArray(data.tenants) ? data.tenants[0] : data.tenants;
  const branchObj = Array.isArray(data.branches) ? data.branches[0] : data.branches;

  return {
    membership: {
      id: data.id,
      tenant_id: data.tenant_id,
      user_id: data.user_id,
      role_id: data.role_id,
      default_branch_id: data.default_branch_id,
      is_active: data.is_active,
      tenant_name: tenantObj?.trade_name ?? null,
      branch_name: branchObj?.name ?? null,
    },
    error: null,
  };
}