"use client";

import React, { useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../features/auth-rbac/permissions";
import { isValidOptionalEmail, sanitizeSingleLineText } from "../../features/shared/validators";

type CustomerRecord = {
  id: string;
  docType: string;
  docNumber: string;
  fullName: string;
  email: string;
  marketingOptIn: boolean;
  deletionRequestedAt: string | null;
};

const INITIAL_CUSTOMERS: CustomerRecord[] = [
  {
    id: "cust-1",
    docType: "CC",
    docNumber: "1029384756",
    fullName: "Camila Andrea Gómez",
    email: "camila.ejemplo@correo.co",
    marketingOptIn: false,
    deletionRequestedAt: null,
  },
  {
    id: "cust-2",
    docType: "",
    docNumber: "",
    fullName: "Comprador Mostrador / Sin correo",
    email: "",
    marketingOptIn: false,
    deletionRequestedAt: null,
  },
];

export default function ClientesPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canManagePrivacy = hasPermission(permissions, "can_manage_privacy_requests");

  const [customers, setCustomers] = useState<CustomerRecord[]>(INITIAL_CUSTOMERS);
  const [query, setQuery] = useState("");
  const [fullName, setFullName] = useState("");
  const [docType, setDocType] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [email, setEmail] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false); // Siempre false por defecto
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const filteredCustomers = customers.filter((c) => {
    const q = sanitizeSingleLineText(query).toLowerCase();
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.docNumber.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const cleanName = sanitizeSingleLineText(fullName);
    const cleanDocType = sanitizeSingleLineText(docType);
    const cleanDocNumber = sanitizeSingleLineText(docNumber);
    const cleanEmail = sanitizeSingleLineText(email);

    if (!cleanName) {
      setErrorMsg("Ingresa un nombre o referencia mínima para el cliente.");
      return;
    }

    if (!isValidOptionalEmail(cleanEmail)) {
      setErrorMsg("El correo electrónico ingresado no tiene un formato válido.");
      return;
    }

    const newRecord: CustomerRecord = {
      id: `cust-${Date.now()}`,
      docType: cleanDocType,
      docNumber: cleanDocNumber,
      fullName: cleanName,
      email: cleanEmail,
      marketingOptIn,
      deletionRequestedAt: null,
    };

    setCustomers((prev) => [newRecord, ...prev]);
    setFullName("");
    setDocType("");
    setDocNumber("");
    setEmail("");
    setMarketingOptIn(false);
    setStatusMsg(`Cliente "${cleanName}" registrado con datos mínimos.`);
  };

  const handleRequestDeletion = (customerId: string) => {
    setErrorMsg(null);
    setStatusMsg(null);

    if (!canManagePrivacy) {
      setErrorMsg("Tu rol no tiene permiso para registrar solicitudes de eliminación de datos.");
      return;
    }

    const nowIso = new Date().toISOString().slice(0, 10);
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? { ...c, marketingOptIn: false, deletionRequestedAt: nowIso }
          : c
      )
    );
    setStatusMsg(
      "Solicitud de eliminación registrada y comunicaciones opcionales desactivadas."
    );
  };

  return (
    <main className="mx-auto max-w-5xl p-4 text-slate-900">
      <header className="mb-4 border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold">TradePOS — Clientes y Privacidad</h1>
        <p className="text-xs text-slate-700">
          Registro con minimización de datos, consentimiento explícito sin casillas premarcadas y
          trazabilidad de solicitudes de eliminación o baja.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Registro de cliente */}
        <section aria-label="Registrar cliente" className="md:col-span-5">
          <form
            onSubmit={handleAddCustomer}
            noValidate
            className="space-y-3 rounded-lg border border-slate-300 bg-white p-4"
          >
            <h2 className="text-base font-semibold">Nuevo registro (datos mínimos)</h2>

            <div>
              <label htmlFor="cust-name" className="block text-xs font-semibold">
                Nombre o referencia del titular *
              </label>
              <input
                id="cust-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm focus:outline focus:outline-2"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor="cust-doctype" className="block text-xs font-semibold">
                  Tipo doc. (opcional)
                </label>
                <input
                  id="cust-doctype"
                  type="text"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  placeholder="CC, NIT, CE..."
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                />
              </div>
              <div>
                <label htmlFor="cust-docnum" className="block text-xs font-semibold">
                  Número (opcional)
                </label>
                <input
                  id="cust-docnum"
                  type="text"
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cust-email" className="block text-xs font-semibold">
                Correo electrónico (opcional; solo si pide envío digital)
              </label>
              <input
                id="cust-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm focus:outline focus:outline-2"
              />
            </div>

            <div className="flex items-start gap-2 pt-1">
              <input
                id="cust-marketing"
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-slate-900 focus:outline focus:outline-2"
              />
              <label htmlFor="cust-marketing" className="cursor-pointer text-xs text-slate-800">
                El titular autorizó explícitamente recibir comunicaciones comerciales o novedades (puede
                darse de baja en cualquier momento).
              </label>
            </div>

            <button
              type="submit"
              className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              Guardar cliente
            </button>
          </form>

          {errorMsg && (
            <p role="alert" className="mt-3 text-xs font-semibold text-red-800">
              {errorMsg}
            </p>
          )}
          {statusMsg && (
            <p role="status" className="mt-3 text-xs font-semibold text-emerald-900">
              {statusMsg}
            </p>
          )}
        </section>

        {/* Listado y gestión de privacidad */}
        <section aria-label="Listado de clientes" className="space-y-3 md:col-span-7">
          <div>
            <label htmlFor="cust-search" className="block text-xs font-semibold">
              Buscar por nombre, documento o correo
            </label>
            <input
              id="cust-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm focus:outline focus:outline-2"
            />
          </div>

          <ul className="space-y-2">
            {filteredCustomers.map((c) => (
              <li
                key={c.id}
                className="rounded-lg border border-slate-300 bg-white p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-sm font-bold">{c.fullName}</p>
                    <p className="text-slate-700">
                      {c.docType || c.docNumber
                        ? `${c.docType || "Doc"}: ${c.docNumber || "Sin número"}`
                        : "Sin documento registrado"}
                      {c.email ? ` · Correo: ${c.email}` : " · Sin correo"}
                    </p>
                    <p className="text-slate-700">
                      Comunicaciones opcionales:{" "}
                      <strong>{c.marketingOptIn ? "Autorizadas" : "No autorizadas / Baja"}</strong>
                      {c.deletionRequestedAt
                        ? ` · Eliminación solicitada: ${c.deletionRequestedAt}`
                        : ""}
                    </p>
                  </div>

                  {!c.deletionRequestedAt && (
                    <button
                      type="button"
                      onClick={() => handleRequestDeletion(c.id)}
                      className="rounded border border-slate-900 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus:outline focus:outline-2"
                    >
                      Solicitar eliminación / baja
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}