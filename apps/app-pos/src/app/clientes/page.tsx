"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DataDeletionRequestForm } from "../../features/privacy/DataDeletionRequestForm";
import {
  ActiveMembership,
  getActiveMembership,
  getCurrentSessionAndUser,
} from "../../lib/authSession";
import {
  createCustomerMinimal,
  fetchCustomersMinimal,
  LiveCustomerRow,
  logPrivacyRequest,
} from "../../lib/remissionsAndCustomersService";
import { getSupabaseClient } from "../../lib/supabaseClient";

export default function ClientesPage() {
  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const [customers, setCustomers] = useState<LiveCustomerRow[]>([]);
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [marketingConsent, setMarketingConsent] = useState<boolean>(false); // Sin premarcar
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsLiveMode(false);
      setCustomers([]);
      setLoading(false);
      return;
    }

    const { user } = await getCurrentSessionAndUser();
    if (!user) {
      setIsLiveMode(false);
      setUserId(null);
      setMembership(null);
      setCustomers([]);
      setErrorMsg("Inicia sesión en el panel principal para ver y registrar clientes.");
      setLoading(false);
      return;
    }

    setUserId(user.id);
    const { membership: active, error: memErr } = await getActiveMembership(user.id);
    if (memErr || !active) {
      setIsLiveMode(false);
      setMembership(null);
      setCustomers([]);
      setErrorMsg(memErr ?? "No se encontró membresía activa.");
      setLoading(false);
      return;
    }

    setMembership(active);
    setIsLiveMode(true);

    const { rows, error } = await fetchCustomersMinimal(active.tenant_id);
    if (error) {
      setErrorMsg(`Error cargando clientes: ${error}`);
      setCustomers([]);
    } else {
      setCustomers(rows);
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

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!fullName.trim()) {
      setErrorMsg("Ingresa el nombre o referencia mínima del cliente.");
      return;
    }
    if (!membership || !isLiveMode) {
      setErrorMsg("Se requiere sesión activa en Supabase para guardar clientes.");
      return;
    }

    setSaving(true);
    const { error } = await createCustomerMinimal({
      tenantId: membership.tenant_id,
      fullName,
      email,
      phone,
      marketingConsent,
    });
    setSaving(false);

    if (error) {
      setErrorMsg(`No se pudo guardar el cliente: ${error}`);
      return;
    }

    setFullName("");
    setEmail("");
    setPhone("");
    setMarketingConsent(false);
    setStatusMsg("Cliente guardado con datos mínimos.");

    const { rows } = await fetchCustomersMinimal(membership.tenant_id);
    setCustomers(rows);
  };

  const handlePrivacyRequest = async (payload: {
    contactValue: string;
    requestType: "delete" | "export";
    confirmed: boolean;
  }) => {
    setErrorMsg(null);
    if (!membership || !isLiveMode) {
      setErrorMsg("Se requiere sesión activa en Supabase para registrar solicitudes.");
      return;
    }

    const { error } = await logPrivacyRequest({
      tenantId: membership.tenant_id,
      userId,
      contactValue: payload.contactValue,
      requestType: payload.requestType,
    });

    if (error) {
      setErrorMsg(`No se pudo auditar la solicitud: ${error}`);
    }
  };

  return (
    <main className="mx-auto max-w-6xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Clientes y Privacidad</h1>
          <p className="text-xs text-slate-700">
            Registro con minimización de datos, consentimiento explícito y solicitudes de exportación/baja.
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

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-6 lg:col-span-6">
          <form
            onSubmit={handleCreateCustomer}
            noValidate
            className="space-y-3 rounded-lg border border-slate-300 bg-white p-4"
          >
            <h2 className="text-base font-semibold">Registrar cliente (datos mínimos)</h2>

            <div>
              <label htmlFor="cust-name" className="block text-xs font-semibold">
                Nombre o referencia
              </label>
              <input
                id="cust-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cust-phone" className="block text-xs font-semibold">
                  Teléfono (opcional)
                </label>
                <input
                  id="cust-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-400 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="cust-email" className="block text-xs font-semibold">
                  Correo (solo si pide envío digital)
                </label>
                <input
                  id="cust-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-400 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                className="h-4 w-4 accent-slate-900"
              />
              <span>Autoriza comunicaciones opcionales (sin premarcar)</span>
            </label>

            <button
              type="submit"
              disabled={saving || !isLiveMode}
              className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar cliente"}
            </button>
          </form>

          <DataDeletionRequestForm onSubmitRequest={handlePrivacyRequest} />
        </section>

        <section className="overflow-x-auto lg:col-span-6">
          <table className="w-full border-collapse border border-slate-300 bg-white text-left text-xs">
            <thead className="bg-slate-100">
              <tr>
                <th className="border border-slate-300 p-2">Nombre</th>
                <th className="border border-slate-300 p-2">Teléfono</th>
                <th className="border border-slate-300 p-2">Correo</th>
                <th className="border border-slate-300 p-2">Comunicaciones</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="border border-slate-300 p-4 text-center text-slate-600">
                    {loading ? "Cargando clientes..." : "No hay clientes registrados."}
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td className="border border-slate-300 p-2 font-semibold">{c.fullName ?? "—"}</td>
                    <td className="border border-slate-300 p-2">{c.phone ?? "—"}</td>
                    <td className="border border-slate-300 p-2">{c.email ?? "—"}</td>
                    <td className="border border-slate-300 p-2">
                      {c.marketingConsent ? "Autorizado" : "No"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}