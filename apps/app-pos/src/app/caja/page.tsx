"use client";

import React, { useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../features/auth-rbac/permissions";
import {
  calculateShiftSummary,
  PettyCashOutflow,
  ShiftPaymentEntry,
} from "../../features/pos/cashRegisterShift";

// Datos de demostración de ventas registradas en el turno actual
const DEMO_SHIFT_PAYMENTS: ShiftPaymentEntry[] = [
  { method: "cash", amount: 145000 },
  { method: "transfer", amount: 82000 },
  { method: "card", amount: 64000 },
  { method: "digital_wallet", amount: 35000 },
];

export default function CajaPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canOperateCash =
    hasPermission(permissions, "can_sell") ||
    hasPermission(permissions, "can_manage_branches_and_cash");

  const [shiftOpen, setShiftOpen] = useState<boolean>(true);
  const [openingCashInput, setOpeningCashInput] = useState<string>("100000");
  const [outflows, setOutflows] = useState<PettyCashOutflow[]>([
    { amount: 12000, reason: "Pago domicilio / mensajería" },
  ]);
  const [outflowAmount, setOutflowAmount] = useState<string>("");
  const [outflowReason, setOutflowReason] = useState<string>("");
  const [countedCashInput, setCountedCashInput] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const openingCash = Math.max(0, Number(openingCashInput) || 0);
  const parsedCountedCash =
    countedCashInput.trim() === "" ? null : Math.max(0, Number(countedCashInput) || 0);

  const summary = calculateShiftSummary({
    openingCash,
    payments: DEMO_SHIFT_PAYMENTS,
    pettyCashOutflows: outflows,
    countedCash: parsedCountedCash,
  });

  const handleAddOutflow = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!canOperateCash) {
      setErrorMessage("Tu rol no tiene permiso para registrar movimientos de caja.");
      return;
    }

    const amount = Number(outflowAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorMessage("Ingresa un monto válido mayor a cero para la salida de caja.");
      return;
    }
    if (!outflowReason.trim()) {
      setErrorMessage("Describe el motivo de la salida menor de caja.");
      return;
    }

    setOutflows((prev) => [...prev, { amount, reason: outflowReason.trim() }]);
    setOutflowAmount("");
    setOutflowReason("");
    setStatusMessage("Salida menor de caja registrada en el turno.");
  };

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!canOperateCash) {
      setErrorMessage("Tu rol no tiene permiso para cerrar turnos de caja.");
      return;
    }

    if (parsedCountedCash === null) {
      setErrorMessage("Ingresa el valor del efectivo contado físicamente antes de cerrar el turno.");
      return;
    }

    setShiftOpen(false);
    setStatusMessage("Turno cerrado y arqueo guardado en la bitácora del comercio.");
  };

  return (
    <main className="mx-auto max-w-5xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Control de Caja y Cierre de Turno</h1>
          <p className="text-xs text-slate-700">
            Sede: Puesto Principal · Caja: Caja 1 · Estado:{" "}
            <strong className="font-semibold">
              {shiftOpen ? "Turno abierto" : "Turno cerrado"}
            </strong>
          </p>
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Columna izquierda: Base inicial y salidas menores */}
        <section aria-label="Movimientos del turno" className="space-y-5 md:col-span-6">
          <div className="rounded-lg border border-slate-300 bg-white p-4">
            <h2 className="text-base font-semibold">1. Base inicial del turno</h2>
            <label htmlFor="opening-cash" className="mt-2 block text-xs font-semibold">
              Efectivo inicial en caja (COP)
            </label>
            <input
              id="opening-cash"
              type="number"
              min="0"
              step="100"
              disabled={!shiftOpen}
              value={openingCashInput}
              onChange={(e) => setOpeningCashInput(e.target.value)}
              className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm disabled:bg-slate-100 focus:outline focus:outline-2"
            />
          </div>

          <div className="rounded-lg border border-slate-300 bg-white p-4">
            <h2 className="text-base font-semibold">2. Salidas menores de caja</h2>
            <p className="mt-1 text-xs text-slate-700">
              Registra gastos menores pagados con efectivo de caja para mantener el cuadre exacto.
            </p>

            <form onSubmit={handleAddOutflow} noValidate className="mt-3 space-y-3">
              <div>
                <label htmlFor="outflow-amount" className="block text-xs font-semibold">
                  Monto salida (COP)
                </label>
                <input
                  id="outflow-amount"
                  type="number"
                  min="1"
                  step="100"
                  disabled={!shiftOpen}
                  value={outflowAmount}
                  onChange={(e) => setOutflowAmount(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100 focus:outline focus:outline-2"
                />
              </div>

              <div>
                <label htmlFor="outflow-reason" className="block text-xs font-semibold">
                  Motivo / soporte
                </label>
                <input
                  id="outflow-reason"
                  type="text"
                  disabled={!shiftOpen}
                  value={outflowReason}
                  onChange={(e) => setOutflowReason(e.target.value)}
                  placeholder="Ej. Compra de bolsas, pago domicilio..."
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100 focus:outline focus:outline-2"
                />
              </div>

              <button
                type="submit"
                disabled={!shiftOpen}
                className="rounded border border-slate-900 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
              >
                Agregar salida menor
              </button>
            </form>

            {outflows.length > 0 && (
              <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200 pt-2 text-xs">
                {outflows.map((item, idx) => (
                  <li key={`${item.reason}-${idx}`} className="flex justify-between py-1.5">
                    <span>{item.reason}</span>
                    <span className="font-semibold">
                      -${item.amount.toLocaleString("es-CO")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Columna derecha: Resumen por medio de pago y arqueo */}
        <section
          aria-label="Resumen y cierre de turno"
          className="rounded-lg border border-slate-300 bg-white p-4 md:col-span-6"
        >
          <h2 className="text-base font-semibold">3. Resumen del turno y arqueo</h2>

          <dl className="mt-3 space-y-1.5 border-b border-slate-300 pb-3 text-xs">
            <div className="flex justify-between">
              <dt>Base inicial:</dt>
              <dd>${summary.openingCash.toLocaleString("es-CO")}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Ventas en efectivo:</dt>
              <dd>${summary.totalsByMethod.cash.toLocaleString("es-CO")}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Transferencias:</dt>
              <dd>${summary.totalsByMethod.transfer.toLocaleString("es-CO")}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Tarjeta / Datáfono:</dt>
              <dd>${summary.totalsByMethod.card.toLocaleString("es-CO")}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Billeteras digitales:</dt>
              <dd>${summary.totalsByMethod.digital_wallet.toLocaleString("es-CO")}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Crédito / Fiado:</dt>
              <dd>${summary.totalsByMethod.credit.toLocaleString("es-CO")}</dd>
            </div>
            <div className="flex justify-between text-red-900">
              <dt>Salidas menores de caja:</dt>
              <dd>-${summary.pettyCashOutflowsTotal.toLocaleString("es-CO")}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold">
              <dt>Efectivo esperado en gaveta:</dt>
              <dd>${summary.expectedCashInDrawer.toLocaleString("es-CO")}</dd>
            </div>
          </dl>

          <form onSubmit={handleCloseShift} noValidate className="mt-4 space-y-3">
            <div>
              <label htmlFor="counted-cash" className="block text-xs font-semibold">
                Efectivo contado físicamente al cierre (COP)
              </label>
              <input
                id="counted-cash"
                type="number"
                min="0"
                step="100"
                disabled={!shiftOpen}
                value={countedCashInput}
                onChange={(e) => setCountedCashInput(e.target.value)}
                placeholder="Ingresa el conteo real de billetes y monedas"
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm disabled:bg-slate-100 focus:outline focus:outline-2"
              />
            </div>

            {summary.cashDifference !== null && (
              <div className="rounded border border-slate-300 bg-slate-50 p-2.5 text-xs">
                <span className="font-semibold">Diferencia de arqueo: </span>
                <span
                  className={
                    summary.cashDifference === 0
                      ? "font-bold text-emerald-900"
                      : summary.cashDifference > 0
                      ? "font-bold text-slate-900"
                      : "font-bold text-red-800"
                  }
                >
                  {summary.cashDifference === 0
                    ? "$0 (Caja cuadrada)"
                    : summary.cashDifference > 0
                    ? `+$${summary.cashDifference.toLocaleString("es-CO")} (Sobrante)`
                    : `-$${Math.abs(summary.cashDifference).toLocaleString("es-CO")} (Faltante)`}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={!shiftOpen}
              className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              Cerrar turno y guardar arqueo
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
      </div>
    </main>
  );
}