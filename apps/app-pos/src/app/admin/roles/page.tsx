"use client";

import React, { useState } from "react";
import {
  DEFAULT_ROLE_TEMPLATES,
  hasPermission,
  RolePermissions,
} from "../../../features/auth-rbac/permissions";
import { RolePermissionsEditor } from "../../../features/auth-rbac/RolePermissionsEditor";

type EditableRole = {
  id: string;
  name: string;
  isSystemAdmin: boolean;
  permissions: RolePermissions;
};

const INITIAL_ROLES: EditableRole[] = [
  {
    id: "role-admin",
    name: "admin",
    isSystemAdmin: true,
    permissions: { ...DEFAULT_ROLE_TEMPLATES.admin },
  },
  {
    id: "role-seller",
    name: "seller",
    isSystemAdmin: false,
    permissions: { ...DEFAULT_ROLE_TEMPLATES.seller },
  },
  {
    id: "role-warehouse",
    name: "warehouse",
    isSystemAdmin: false,
    permissions: { ...DEFAULT_ROLE_TEMPLATES.warehouse },
  },
];

export default function RolesAdminPage() {
  // En producción, estos permisos vienen del miembro activo en tenant_members + roles
  const actorPermissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canManageRoles = hasPermission(actorPermissions, "can_manage_users_roles");

  const [rolesList, setRolesList] = useState<EditableRole[]>(INITIAL_ROLES);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("role-seller");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedRole =
    rolesList.find((r) => r.id === selectedRoleId) ?? rolesList[0];

  const handlePermissionsChange = (nextPermissions: RolePermissions) => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!canManageRoles) {
      setErrorMessage("Tu rol no tiene permiso para modificar roles y permisos.");
      return;
    }

    setRolesList((prev) =>
      prev.map((role) =>
        role.id === selectedRole.id ? { ...role, permissions: nextPermissions } : role
      )
    );
  };

  const handleResetTemplate = () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!canManageRoles) {
      setErrorMessage("Tu rol no tiene permiso para restablecer plantillas.");
      return;
    }

    const templateKey =
      selectedRole.name === "admin" ||
      selectedRole.name === "seller" ||
      selectedRole.name === "warehouse"
        ? selectedRole.name
        : null;

    if (!templateKey) {
      setErrorMessage("Este rol no tiene plantilla base predeterminada.");
      return;
    }

    setRolesList((prev) =>
      prev.map((role) =>
        role.id === selectedRole.id
          ? { ...role, permissions: { ...DEFAULT_ROLE_TEMPLATES[templateKey] } }
          : role
      )
    );
    setStatusMessage(`Permisos de "${selectedRole.name}" restablecidos a su plantilla base.`);
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!canManageRoles) {
      setErrorMessage("Tu rol no tiene permiso para guardar cambios de roles.");
      return;
    }

    setStatusMessage(
      `Cambios guardados para el rol "${selectedRole.name}". Listos para sincronizar con la base de datos.`
    );
  };

  return (
    <main className="mx-auto max-w-5xl p-4 text-slate-900">
      <header className="mb-4 border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold">TradePOS — Roles y Permisos Editables</h1>
        <p className="text-xs text-slate-700">
          Ajusta qué puede hacer cada rol en el comercio (vender, emitir remisiones, ver costos, gestionar inventario o privacidad).
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Selector de rol */}
        <section aria-label="Lista de roles" className="space-y-2 md:col-span-4">
          <h2 className="text-sm font-semibold">Roles del comercio</h2>
          <ul className="space-y-2">
            {rolesList.map((role) => {
              const isSelected = role.id === selectedRole.id;
              return (
                <li key={role.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRoleId(role.id);
                      setStatusMessage(null);
                      setErrorMessage(null);
                    }}
                    aria-pressed={isSelected}
                    className={`w-full rounded border px-3 py-2 text-left text-sm font-medium focus:outline focus:outline-2 focus:outline-offset-2 ${
                      isSelected
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <span>{role.name}</span>
                    {role.isSystemAdmin && (
                      <span className="ml-2 text-xs opacity-80">(Admin base)</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Editor de permisos */}
        <section aria-label="Configuración de permisos" className="md:col-span-8">
          <form onSubmit={handleSaveRole} className="space-y-4">
            <RolePermissionsEditor
              roleName={selectedRole.name}
              permissions={selectedRole.permissions}
              disabled={!canManageRoles}
              onChange={handlePermissionsChange}
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleResetTemplate}
                disabled={!canManageRoles}
                className="rounded border border-slate-800 bg-white px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
              >
                Restablecer plantilla base
              </button>

              <button
                type="submit"
                disabled={!canManageRoles}
                className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
              >
                Guardar permisos del rol
              </button>
            </div>
          </form>

          {errorMessage && (
            <p role="alert" className="mt-3 text-xs font-semibold text-red-800">
              {errorMessage}
            </p>
          )}
          {statusMessage && (
            <p role="status" className="mt-3 text-xs font-semibold text-emerald-900">
              {statusMessage}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}