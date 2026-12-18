"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ActiveMembership,
  getActiveMembership,
  getCurrentSessionAndUser,
} from "../../../lib/authSession";
import { fetchAuditLogs, LiveAuditLogRow } from "../../../lib/adminService";
import { getSupabaseClient } from "../../../lib/supabaseClient";

export default function AuditoriaAdminPage() {
  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [rows, setRows] = useState<LiveAuditLogRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMsg("Supabase no está configurado en .env.local.");
      setLoading(false);
      return;
    }

    const { user } = await getCurrentSessionAndUser();
    if (!user) {
      setErrorMsg("Inicia sesión en el panel principal para consultar la bitácora.");
      setLoading(false);
      return;
    }

    const { membership: active, error: memErr } = await getActiveMembership(user.id);
    if (memErr || !active) {
      setErrorMsg(memErr ?? "No se encontró membresía activa.");
      setLoading(false);
      return;
    }

    setMembership(active);
    const { rows: logs, error } = await fetchAuditLogs(active.tenant_id);
    if (error) {
      setErrorMsg(`Error cargando auditoría: ${error}`);
      setRows([]);
    } else {
      setRows(logs);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <main className="mx-auto max-w-6xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <Link href="/" className="text-xs underline">
            ← Volver al panel
          </Link>
          <h1 className="mt-1 text-xl font-bold">Bitácora de Auditoría</h1>
          <p className="text-xs text-slate-700">
            Cierres de caja, cambios de permisos, solicitudes de privacidad y acciones críticas.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="rounded border border-slate-900 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 disabled:opacity-50"
        >
          {loading ? "Actualizando..." : "Refrescar"}
        </button>
      </header>

      {errorMsg && (
        <p role="alert" className="mb-4 text-xs font-semibold text-red-800">
          {errorMsg}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-slate-300 bg-white text-left text-xs">
          <thead className="bg-slate-100">
            <tr>
              <th className="border border-slate-300 p-2">Fecha</th>
              <th className="border border-slate-300 p-2">Acción</th>
              <th className="border border-slate-300 p-2">Entidad</th>
              <th className="border border-slate-300 p-2">Detalle</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="border border-slate-300 p-4 text-center text-slate-600">
                  {loading
                    ? "Cargando registros..."
                    : `Sin registros de auditoría para ${membership?.tenant_name ?? "este comercio"}.`}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td className="border border-slate-300 p-2 whitespace-nowrap">
                    {new Date(r.createdAt).toLocaleString("es-CO")}
                  </td>
                  <td className="border border-slate-300 p-2 font-mono font-semibold">{r.action}</td>
                  <td className="border border-slate-300 p-2">{r.entityType ?? "—"}</td>
                  <td className="border border-slate-300 p-2 font-mono text-[11px]">
                    {r.metadata ? JSON.stringify(r.metadata) : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}