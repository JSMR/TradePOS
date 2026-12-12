"use client";

import React, { useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../../features/auth-rbac/permissions";
import { AuditActionCategory, AuditLogEntry } from "../../../features/audit/auditLog";

const SAMPLE_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "aud-001",
    tenantId: "tenant-piloto",
    actorLabel: "Admin Comercio",
    action: "role_permissions_updated",
    entityType: "roles",
    entityId: "role-seller",
    summary: "Permisos de rol 'seller' revisados: emisión de remisiones y ventas activas.",
    createdAt: "2026-12-12T16:10:00.000Z",
  },
  {
    id: "aud-002",
    tenantId: "tenant-piloto",
    actorLabel: "Cajero Turno 1",
    action: "remission_converted_to_sale",
    entityType: "documents",
    entityId: "REM-000101",
    summary: "Remisión REM-000101 convertida a comprobante interno; reserva liberada.",
    createdAt: "2026-12-12T17:05:00.000Z",
  },
  {
    id: "aud-003",
    tenantId: "tenant-piloto",
    actorLabel: "Admin Comercio",
    action: "privacy_deletion_requested",
    entityType: "customers",
    entityId: "cust-1",
    summary: "Solicitud de eliminación / baja de comunicaciones registrada para titular.",
    createdAt: "2026-12-12T17:42:00.000Z",
  },
];

const ACTION_LABELS: Record<AuditActionCategory, string> = {
  role_permissions_updated: "Cambio de permisos de rol",
  remission_converted_to_sale: "Remisión convertida a venta",
  inventory_adjustment: "Ajuste / merma de inventario",
  cash_shift_closed: "Cierre de turno de caja",
  privacy_deletion_requested: "Solicitud de privacidad / eliminación",
  dian_config_updated: "Cambio en configuración electrónica",
};

export default function AuditoriaPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canAudit =
    hasPermission(permissions, "can_manage_users_roles") ||
    hasPermission(permissions, "can_manage_privacy_requests");

  const [actionFilter, setActionFilter] = useState<string>("all");

  if (!canAudit) {
    return (
      <main className="mx-auto max-w-4xl p-4 text-slate-900">
        <p role="alert" className="text-sm font-semibold text-red-800">
          Tu rol actual no tiene permiso para consultar la bitácora de auditoría.
        </p>
      </main>
    );
  }

  const visibleLogs = SAMPLE_AUDIT_LOGS.filter((log) =>
    actionFilter === "all" ? true : log.action === actionFilter
  );

  return (
    <main className="mx-auto max-w-5xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Bitácora de Auditoría</h1>
          <p className="text-xs text-slate-700">
            Registro trazable de acciones críticas por comercio sin almacenar datos personales
            innecesarios.
          </p>
        </div>

        <div>
          <label htmlFor="audit-filter" className="mr-2 text-xs font-semibold">
            Evento:
          </label>
          <select
            id="audit-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
          >
            <option value="all">Todos los eventos</option>
            {Object.entries(ACTION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-slate-300 bg-slate-100 text-slate-900">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">Fecha (UTC)</th>
              <th scope="col" className="px-3 py-2 font-semibold">Evento</th>
              <th scope="col" className="px-3 py-2 font-semibold">Responsable</th>
              <th scope="col" className="px-3 py-2 font-semibold">Referencia</th>
              <th scope="col" className="px-3 py-2 font-semibold">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visibleLogs.map((log) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                  {log.createdAt.replace("T", " ").slice(0, 19)}
                </td>
                <td className="px-3 py-2 font-medium">
                  {ACTION_LABELS[log.action]}
                </td>
                <td className="px-3 py-2">{log.actorLabel}</td>
                <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-700">
                  {log.entityType}:{log.entityId}
                </td>
                <td className="px-3 py-2 text-slate-800">{log.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}