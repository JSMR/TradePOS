"use client";

import React, { useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../../features/auth-rbac/permissions";
import { DataDeletionRequestForm } from "../../../features/privacy/DataDeletionRequestForm";

type ModulesConfig = {
  variants: boolean;
  lot_expiry: boolean;
  tables_or_shifts: boolean;
  ecommerce_api: boolean;
};

type DianStatus = "disabled" | "pending" | "active";

export default function ConfiguracionPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canManageIntegrations = hasPermission(permissions, "can_manage_integrations");
  const canManagePrivacy = hasPermission(permissions, "can_manage_privacy_requests");

  const [tradeName, setTradeName] = useState("Comercio Piloto TradePOS");
  const [modules, setModules] = useState<ModulesConfig>({
    variants: false,
    lot_expiry: false,
    tables_or_shifts: true,
    ecommerce_api: false,
  });

  // Preparación futura para facturación electrónica / DEE POS (sin forzar emisión activa)
  const [dianStatus, setDianStatus] = useState<DianStatus>("disabled");
  const [dianProvider, setDianProvider] = useState("");
  const [dianResolution, setDianResolution] = useState("");

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleModule = (key: keyof ModulesConfig) => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!canManageIntegrations) {
      setErrorMessage("Tu rol no tiene permiso para modificar módulos o configuración.");
      return;
    }
    setModules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!canManageIntegrations) {
      setErrorMessage("Tu rol no tiene permiso para guardar la configuración del comercio.");
      return;
    }

    if (dianStatus === "active" && !dianResolution.trim()) {
      setErrorMessage(
        "Si marcas la emisión electrónica como activa, ingresa la resolución de numeración vigente."
      );
      return;
    }

    setStatusMessage(
      `Configuración guardada para "${tradeName}". Estado electrónico: ${dianStatus}.`
    );
  };

  const handlePrivacyRequest = async (payload: {
    contactValue: string;
    requestType: "delete" | "export";
    confirmed: boolean;
  }) => {
    if (!canManagePrivacy) {
      setErrorMessage("Tu rol no tiene permiso para gestionar solicitudes de privacidad.");
      return;
    }
    setErrorMessage(null);
    setStatusMessage(
      `Solicitud (${payload.requestType}) registrada para el titular indicado.`
    );
  };

  return (
    <main className="mx-auto max-w-5xl p-4 text-slate-900">
      <header className="mb-4 border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold">TradePOS — Configuración del Comercio y Privacidad</h1>
        <p className="text-xs text-slate-700">
          Activa solo los módulos que tu comercio necesita y habilita la emisión electrónica
          únicamente cuando cuentes con numeración y conexión configurada.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Columna izquierda: Módulos y preparación electrónica */}
        <section aria-label="Módulos y emisión electrónica" className="md:col-span-7">
          <form onSubmit={handleSaveConfig} noValidate className="space-y-5 rounded-lg border border-slate-300 bg-white p-4">
            <div>
              <label htmlFor="trade-name" className="block text-xs font-semibold">
                Nombre comercial
              </label>
              <input
                id="trade-name"
                type="text"
                value={tradeName}
                onChange={(e) => setTradeName(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm focus:outline focus:outline-2"
              />
            </div>

            <fieldset className="space-y-2 border-t border-slate-200 pt-3">
              <legend className="text-sm font-semibold">Módulos operativos</legend>

              <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs">
                <span>Variantes de producto (tallas, presentaciones, empaques)</span>
                <input
                  type="checkbox"
                  checked={modules.variants}
                  onChange={() => toggleModule("variants")}
                  className="h-4 w-4 accent-slate-900 focus:outline focus:outline-2"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs">
                <span>Control de lotes y fechas de vencimiento</span>
                <input
                  type="checkbox"
                  checked={modules.lot_expiry}
                  onChange={() => toggleModule("lot_expiry")}
                  className="h-4 w-4 accent-slate-900 focus:outline focus:outline-2"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs">
                <span>Turnos de caja y operación de mostrador</span>
                <input
                  type="checkbox"
                  checked={modules.tables_or_shifts}
                  onChange={() => toggleModule("tables_or_shifts")}
                  className="h-4 w-4 accent-slate-900 focus:outline focus:outline-2"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-xs">
                <span>Integración API / Webhooks con tienda online</span>
                <input
                  type="checkbox"
                  checked={modules.ecommerce_api}
                  onChange={() => toggleModule("ecommerce_api")}
                  className="h-4 w-4 accent-slate-900 focus:outline focus:outline-2"
                />
              </label>
            </fieldset>

            <fieldset className="space-y-3 border-t border-slate-200 pt-3">
              <legend className="text-sm font-semibold">
                Emisión electrónica / DEE POS (opcional / futura)
              </legend>
              <p className="text-xs text-slate-700">
                Puedes operar con remisiones y comprobantes internos sin activar la emisión
                electrónica hasta que tu negocio esté listo.
              </p>

              <div>
                <label htmlFor="dian-status" className="block text-xs font-semibold">
                  Estado de habilitación electrónica
                </label>
                <select
                  id="dian-status"
                  value={dianStatus}
                  onChange={(e) => setDianStatus(e.target.value as DianStatus)}
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-xs focus:outline focus:outline-2"
                >
                  <option value="disabled">Desactivada (solo operación interna / remisiones)</option>
                  <option value="pending">En preparación / pruebas</option>
                  <option value="active">Activa con numeración configurada</option>
                </select>
              </div>

              <div>
                <label htmlFor="dian-provider" className="block text-xs font-semibold">
                  Proveedor o canal electrónico (opcional)
                </label>
                <input
                  id="dian-provider"
                  type="text"
                  value={dianProvider}
                  onChange={(e) => setDianProvider(e.target.value)}
                  placeholder="Ej. Conexión propia o proveedor autorizado"
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-xs focus:outline focus:outline-2"
                />
              </div>

              <div>
                <label htmlFor="dian-resolution" className="block text-xs font-semibold">
                  Resolución de numeración (cuando aplique)
                </label>
                <input
                  id="dian-resolution"
                  type="text"
                  value={dianResolution}
                  onChange={(e) => setDianResolution(e.target.value)}
                  placeholder="Número y rango de resolución vigente"
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-xs focus:outline focus:outline-2"
                />
              </div>
            </fieldset>

            <button
              type="submit"
              className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              Guardar configuración
            </button>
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

        {/* Columna derecha: Solicitudes de privacidad y eliminación de datos */}
        <section aria-label="Gestión de privacidad y eliminación de datos" className="md:col-span-5">
          <DataDeletionRequestForm onSubmitRequest={handlePrivacyRequest} />
        </section>
      </div>
    </main>
  );
}