"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../features/auth-rbac/permissions";
import {
  ActiveMembership,
  getActiveMembership,
  getCurrentSessionAndUser,
} from "../../lib/authSession";
import {
  convertRemissionToSale,
  fetchRemissions,
  LiveRemissionRow,
} from "../../lib/remissionsAndCustomersService";
import { getSupabaseClient } from "../../lib/supabaseClient";

type PaymentChoice = "cash" | "transfer" | "card" | "digital_wallet" | "credit" | "other";

export default function RemisionesPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canConvert =
    hasPermission(permissions, "can_sell") && hasPermission(permissions, "can_issue_remission");

  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rows, setRows] = useState<LiveRemissionRow[]>([]);
  const [paymentByDoc, setPaymentByDoc] = useState<Record<string, PaymentChoice>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsLiveMode(false);
      setRows([]);
      setErrorMsg("Supabase no está configurado en .env.local.");
      setLoading(false);
      return;
    }

    const { user } = await getCurrentSessionAndUser();
    if (!user) {
      setIsLiveMode(false);
      setUserId(null);
      setMembership(null);
      setRows([]);
      setErrorMsg("Inicia sesión en el panel principal para ver las remisiones.");
      setLoading(false);
      return;
    }

    setUserId(user.id);
    const { membership: active, error: memErr } = await getActiveMembership(user.id);
    if (memErr || !active) {
      setIsLiveMode(false);
      setMembership(null);
      setRows([]);
      setErrorMsg(memErr ?? "No se encontró membresía activa.");
      setLoading(false);
      return;
    }

    setMembership(active);
    setIsLiveMode(true);

    const { rows: remRows, error: remErr } = await fetchRemissions(active.tenant_id);
    if (remErr) {
      setErrorMsg(`Error cargando remisiones: ${remErr}`);
      setRows([]);
    } else {
      setRows(remRows);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      loadData();
    });
    return () => sub.subscription.unsubscribe();
  }, [loadData]);

  const handleConvert = async (remId: string) => {
    setErrorMsg(null);
    setStatusMsg(null);

    if (!canConvert) {
      setErrorMsg("Tu rol no tiene permiso para convertir remisiones en venta.");
      return;
    }
    if (!membership || !isLiveMode) {
      setErrorMsg("Se requiere sesión activa en Supabase para convertir remisiones.");
      return;
    }

    setBusyId(remId);
    const method = paymentByDoc[remId] ?? "cash";
    const { saleDocId, alreadyConverted, error } = await convertRemissionToSale({
      tenantId: membership.tenant_id,
      remissionId: remId,
      paymentMethod: method,
      userId,
    });
    setBusyId(null);

    if (error) {
      setErrorMsg(`No se pudo convertir la remisión: ${error}`);
      return;
    }

    const { rows: refreshed } = await fetchRemissions(membership.tenant_id);
    setRows(refreshed);

    if (alreadyConverted) {
      setStatusMsg("Esta remisión ya estaba convertida; no se duplicó la venta.");
    } else {
      setStatusMsg(`Remisión convertida en venta emitida (ID: ${saleDocId}).`);
    }
  };

  return (
    <main className="mx-auto max-w-6xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Remisiones y Pedidos</h1>
          <p className="text-xs text-slate-700">
            Convierte remisiones pendientes en venta idempotente, liberando reserva y descontando stock.
          </p>
        </div>
        <span
          className={`rounded px-2.5 py-1 text-xs font-semibold ${
            isLiveMode ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-800"
          }`}
        >
          {loading ? "Cargando..." : isLiveMode ? membership?.tenant_name ?? "Conectado" : "Sin sesión"}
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

      <section aria-label="Listado de remisiones" className="overflow-x-auto">
        <table className="w-full border-collapse border border-slate-300 bg-white text-left text-xs">
          <thead className="bg-slate-100">
            <tr>
              <th className="border border-slate-300 p-2">Folio</th>
              <th className="border border-slate-300 p-2">Canal</th>
              <th className="border border-slate-300 p-2">Estado</th>
              <th className="border border-slate-300 p-2">Total</th>
              <th className="border border-slate-300 p-2">Acción</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="border border-slate-300 p-4 text-center text-slate-600">
                  {loading ? "Consultando remisiones..." : "No hay remisiones registradas."}
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const isConverted = r.status === "converted";
                const chosenMethod = paymentByDoc[r.id] ?? "cash";

                return (
                  <tr key={r.id}>
                    <td className="border border-slate-300 p-2 font-mono">
                      {r.prefix ?? "REM"}-{r.numberSeq ?? r.id.slice(0, 6)}
                    </td>
                    <td className="border border-slate-300 p-2">{r.channel}</td>
                    <td className="border border-slate-300 p-2 font-semibold">{r.status}</td>
                    <td className="border border-slate-300 p-2">
                      ${r.grandTotal.toLocaleString("es-CO")}
                    </td>
                    <td className="border border-slate-300 p-2">
                      {isConverted ? (
                        <span className="text-emerald-900 font-semibold">Convertida</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Medio de pago para ${r.id}`}
                            value={chosenMethod}
                            onChange={(e) =>
                              setPaymentByDoc((prev) => ({
                                ...prev,
                                [r.id]: e.target.value as PaymentChoice,
                              }))
                            }
                            disabled={busyId === r.id}
                            className="rounded border border-slate-400 bg-white px-2 py-1 text-xs"
                          >
                            <option value="cash">Efectivo</option>
                            <option value="transfer">Transferencia</option>
                            <option value="card">Tarjeta</option>
                            <option value="digital_wallet">Billetera</option>
                            <option value="credit">Crédito</option>
                          </select>
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleConvert(r.id)}
                            className="rounded bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            {busyId === r.id ? "Convirtiendo..." : "Convertir a venta"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}