"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ALL_PERMISSIONS_DISABLED,
  DEFAULT_ROLE_TEMPLATES,
  hasPermission,
  PermissionKey,
  RolePermissions,
} from "../../../features/auth-rbac/permissions";
import {
  ActiveMembership,
  getActiveMembership,
  getCurrentSessionAndUser,
} from "../../../lib/authSession";
import {
  fetchTenantRoles,
  LiveRoleRow,
  updateRolePermissions,
} from "../../../lib/adminService";
import { getSupabaseClient } from "../../../lib/supabaseClient";

const PERMISSION_LABELS: Record<PermissionKey, string> = {
  can_sell: "Registrar ventas en POS",
  can_issue_remission: "Emitir remisiones internas",
  can_issue_electronic_doc: "Emitir documentos electrónicos (DIAN)",
  can_void_or_credit_note: "Anular documentos / emitir notas crédito",
  can_apply_discount: "Aplicar descuentos en venta",
  can_view_cost: "Ver costos de compra y márgenes",
  can_manage_inventory: "Gestionar inventario, compras y mermas",
  can_manage_branches_and_cash: "Administrar sedes, cajas y cierres",
  can_manage_users_roles: "Gestionar usuarios y roles",
  can_manage_integrations: "Configurar integraciones / APIs",
  can_manage_privacy_requests: "Atender solicitudes de privacidad y baja",
};

const PERMISSION_KEYS = Object.keys(PERMISSION_LABELS) as PermissionKey[];

function normalizePermissions(raw: Partial<RolePermissions>): RolePermissions {
  return {
    ...ALL_PERMISSIONS_DISABLED,
    ...raw,
  };
}

export default function RolesAdminPage() {
  const canManageRoles = hasPermission(DEFAULT_ROLE_TEMPLATES.admin, "can_manage_users_roles");

  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const [roles, setRoles] = useState<LiveRoleRow[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [draftPermissions, setDraftPermissions] = useState<RolePermissions>({
    ...ALL_PERMISSIONS_DISABLED,
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsLiveMode(false);
      setRoles([]);
      setErrorMsg("Supabase no está configurado en .env.local.");
      setLoading(false);
      return;
    }

    const { user } = await getCurrentSessionAndUser();
    if (!user) {
      setIsLiveMode(false);
      setUserId(null);
      setMembership(null);
      setRoles([]);
      setErrorMsg("Inicia sesión en el panel principal para editar los roles.");
      setLoading(false);
      return;
    }

    setUserId(user.id);
    const { membership: active, error: memErr } = await getActiveMembership(user.id);
    if (memErr || !active) {
      setIsLiveMode(false);
      setMembership(null);
      setRoles([]);
      setErrorMsg(memErr ?? "No se encontró una membresía activa.");
      setLoading(false);
      return;
    }

    setMembership(active);
    setIsLiveMode(true);

    const { rows, error } = await fetchTenantRoles(active.tenant_id);
    if (error) {
      setErrorMsg(`Error cargando roles: ${error}`);
      setRoles([]);
      setLoading(false);
      return;
    }

    setRoles(rows);
    if (rows.length > 0) {
      setSelectedRoleId((prev) => {
        const target = rows.find((r) => r.id === prev) ?? rows[0];
        setDraftPermissions(normalizePermissions(target.permissions));
        return target.id;
      });
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadRoles();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      loadRoles();
    });
    return () => sub.subscription.unsubscribe();
  }, [loadRoles]);

  const selectedRole = roles.find((r) => r.id === selectedRoleId) ?? null;

  const handleSelectRole = (roleId: string) => {
    setStatusMsg(null);
    setErrorMsg(null);
    setSelectedRoleId(roleId);
    const found = roles.find((r) => r.id === roleId);
    if (found) {
      setDraftPermissions(normalizePermissions(found.permissions));
    }
  };

  const handleToggle = (key: PermissionKey) => {
    setDraftPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);

    if (!canManageRoles) {
      setErrorMsg("No tienes permiso para modificar roles.");
      return;
    }
    if (!isLiveMode || !membership || !selectedRole) {
      setErrorMsg("Selecciona un rol válido con sesión activa en Supabase.");
      return;
    }

    setSaving(true);
    const { error } = await updateRolePermissions({
      tenantId: membership.tenant_id,
      roleId: selectedRole.id,
      roleName: selectedRole.name,
      permissions: draftPermissions,
      userId,
    });
    setSaving(false);

    if (error) {
      setErrorMsg(`No se pudieron guardar los permisos: ${error}`);
      return;
    }

    setRoles((prev) =>
      prev.map((r) =>
        r.id === selectedRole.id ? { ...r, permissions: { ...draftPermissions } } : r
      )
    );
    setStatusMsg(
      `Permisos del rol "${selectedRole.name}" actualizados en Supabase y registrados en auditoría.`
    );
  };

  return (
    <main className="mx-auto max-w-4xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <Link href="/" className="text-xs underline">
            ← Volver al panel
          </Link>
          <h1 className="mt-1 text-xl font-bold">Roles y Permisos</h1>
          <p className="text-xs text-slate-700">
            Ajusta los permisos por rol de tu comercio; cada cambio queda registrado en auditoría.
          </p>
        </div>

        <span
          className={`rounded px-2.5 py-1 text-xs font-semibold ${
            isLiveMode ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-800"
          }`}
        >
          {loading
            ? "Cargando..."
            : isLiveMode
              ? membership?.tenant_name ?? "Conectado"
              : "Sin sesión"}
        </span>
      </header>

      {errorMsg && (
        <p role="alert" className="mb-4 text-xs font-semibold text-red-800">
          {errorMsg}
        </p>
      )}
      {statusMsg && (
        <p role="status" className="mb-4 text-xs font-semibold text-emerald-900">
          {statusMsg}
        </p>
      )}

      {roles.length === 0 ? (
        <p className="rounded-lg border border-slate-300 bg-white p-4 text-xs text-slate-600">
          {loading ? "Consultando roles..." : "No hay roles registrados para este comercio."}
        </p>
      ) : (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-lg border border-slate-300 bg-white p-4"
        >
          <div>
            <label htmlFor="role-select" className="block text-xs font-semibold">
              Rol a editar
            </label>
            <select
              id="role-select"
              value={selectedRoleId}
              onChange={(e) => handleSelectRole(e.target.value)}
              disabled={saving}
              className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm focus:outline focus:outline-2"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="space-y-2 border-t border-slate-200 pt-3">
            <legend className="text-xs font-semibold text-slate-800">
              Permisos habilitados
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PERMISSION_KEYS.map((key) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(draftPermissions[key])}
                    onChange={() => handleToggle(key)}
                    disabled={saving}
                    className="h-4 w-4 accent-slate-900 focus:outline focus:outline-2"
                  />
                  <span>{PERMISSION_LABELS[key]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={saving || !selectedRole}
            className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            {saving ? "Guardando..." : "Guardar permisos del rol"}
          </button>
        </form>
      )}
    </main>
  );
}