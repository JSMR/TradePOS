"use client";

import React, { useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../features/auth-rbac/permissions";
import { parseNonNegativeNumber, parsePositiveNumber, sanitizeSingleLineText } from "../../features/shared/validators";
import { AuditLogEntry, createAuditEntry } from "../../features/audit/auditLog";

type CashMovement = {
  id: string;
  type: "cash_in" | "cash_out";
  amount: number;
  note: string;
};

export default function CajaPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canManageCash = hasPermission(permissions, "can_manage_branches_and_cash");

  const [shiftOpen, setShiftOpen] = useState<boolean>(true);
  const [cashRegisterName, setCashRegisterName] = useState<string>("Caja Principal — Sede Centro");
  const [openingCashInput, setOpeningCashInput] = useState<string>("100000");

  const [movements, setMovements] = useState<CashMovement[]>([
    { id: "mov-1", type: "cash_in", amount: 85000, note: "Ventas en efectivo turno mañana" },
    { id: "mov-2", type: "cash_out", amount: 12000, note: "Bolsas y suministros menores" },
  ]);

  const [movType, setMovType] = useState<"cash_in" | "cash_out">("cash_out");
  const [movAmountInput, setMovAmountInput] = useState<string>("");
  const [movNoteInput, setMovNoteInput] = useState<string>("");

  const [countedCashInput, setCountedCashInput] = useState<string>("173000");
  const [lastAuditEvent, setLastAuditEvent] = useState<AuditLogEntry | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const openingCash = parseNonNegativeNumber(openingCashInput) ?? 0;

  const totalCashIn = movements
    .filter((m) => m.type === "cash_in")
    .reduce((acc, m) => acc + m.amount, 0);

  const totalCashOut = movements
    .filter((m) => m.type === "cash_out")
    .reduce((acc, m) => acc + m.amount, 0);

  const expectedCash = openingCash + totalCashIn - totalCashOut;
  const countedCash = parseNonNegativeNumber(countedCashInput) ?? 0;
  const cashDifference = countedCash - expectedCash;

  const handleOpenShift = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!canManageCash) {
      setErrorMsg("Tu rol no tiene permiso para operar o abrir turnos de caja.");
      return;
    }

    const validBase = parseNonNegativeNumber(openingCashInput);
    if (validBase === null) {
      setErrorMsg("Ingresa una base inicial válida (0 o mayor).");
      return;
    }

    setMovements([]);
    setShiftOpen(true);
    setStatusMsg(`Turno abierto en "${sanitizeSingleLineText(cashRegisterName)}" con base de $${validBase.toLocaleString("es-CO")}.`);
  };

  const handleAddMovement = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!canManageCash) {
      setErrorMsg("Tu rol no tiene permiso para registrar movimientos de caja.");
      return;
    }

    if (!shiftOpen) {
      setErrorMsg("El turno está cerrado. Abre un nuevo turno para registrar movimientos.");
      return;
    }

    const amount = parsePositiveNumber(movAmountInput);
    if (amount === null) {
      setErrorMsg("Ingresa un monto válido mayor que cero.");
      return;
    }

    const cleanNote = sanitizeSingleLineText(movNoteInput) || (movType === "cash_in" ? "Ingreso de efectivo" : "Salida de efectivo");

    setMovements((prev) => [
      ...prev,
      {
        id: `mov-${Date.now()}`,
        type: movType,
        amount,
        note: cleanNote,
      },
    ]);

    setMovAmountInput("");
    setMovNoteInput("");
    setStatusMsg("Movimiento registrado en el turno actual.");
  };

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!canManageCash) {
      setErrorMsg("Tu rol no tiene permiso para cerrar turnos de caja.");
      return;
    }

    const validCount = parseNonNegativeNumber(countedCashInput);
    if (validCount === null) {
      setErrorMsg("Ingresa un conteo de efectivo válido para el cierre.");
      return;
    }

    setShiftOpen(false);
    const auditEntry = createAuditEntry({
      tenantId: "tenant-piloto",
      actorLabel: "Responsable Caja",
      action: "cash_shift_closed",
      entityType: "cash_registers",
      entityId: sanitizeSingleLineText(cashRegisterName) || "caja-principal",
      summary: `Cierre de turno: esperado $${expectedCash.toLocaleString("es-CO")}, contado $${validCount.toLocaleString("es-CO")}, diferencia $${cashDifference.toLocaleString("es-CO")}.`,
    });
    setLastAuditEvent(auditEntry);
    setStatusMsg("Turno cerrado y arqueo registrado.");
  };

  return (
    <main className="mx-auto max-w-5xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Caja y Cierre de Turno</h1>
          <p className="text-xs text-slate-700">
            Control de base inicial, ingresos/salidas de efectivo y arqueo al cerrar turno.
          </p>
        </div>

        <span
          className={`rounded px-3 py-1 text-xs font-semibold ${
            shiftOpen ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-800"
          }`}
        >
          Estado del turno: {shiftOpen ? "Abierto" : "Cerrado"}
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

      <div className="grid gap-6 md:grid-cols-12">
        {/* Columna izquierda: Apertura y movimientos */}
        <section aria-label="Apertura y movimientos de caja" className="space-y-4 md:col-span-6">
          <form
            onSubmit={handleOpenShift}
            noValidate
            className="space-y-3 rounded-lg border border-slate-300 bg-white p-4"
          >
            <h2 className="text-base font-semibold">Apertura de turno</h2>

            <div>
              <label htmlFor="cash-register-name" className="block text-xs font-semibold">
                Caja o puesto
              </label>
              <input
                id="cash-register-name"
                type="text"
                value={cashRegisterName}
                onChange={(e) => setCashRegisterName(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-xs focus:outline focus:outline-2"
              />
            </div>

            <div>
              <label htmlFor="opening-cash" className="block text-xs font-semibold">
                Base inicial de efectivo
              </label>
              <input
                id="opening-cash"
                type="number"
                min="0"
                step="any"
                value={openingCashInput}
                onChange={(e) => setOpeningCashInput(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm focus:outline focus:outline-2"
              />
            </div>

            <button
              type="submit"
              className="rounded border border-slate-900 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              {shiftOpen ? "Reiniciar / Abrir nuevo turno" : "Abrir turno"}
            </button>
          </form>

          <form
            onSubmit={handleAddMovement}
            noValidate
            className="space-y-3 rounded-lg border border-slate-300 bg-white p-4"
          >
            <h2 className="text-base font-semibold">Movimiento de efectivo en turno</h2>

            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label htmlFor="mov-type" className="block text-xs font-semibold">
                  Tipo
                </label>
                <select
                  id="mov-type"
                  value={movType}
                  onChange={(e) => setMovType(e.target.value as "cash_in" | "cash_out")}
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                >
                  <option value="cash_out">Salida de efectivo / gasto menor</option>
                  <option value="cash_in">Entrada de efectivo</option>
                </select>
              </div>

              <div>
                <label htmlFor="mov-amount" className="block text-xs font-semibold">
                  Monto
                </label>
                <input
                  id="mov-amount"
                  type="number"
                  min="0"
                  step="any"
                  value={movAmountInput}
                  onChange={(e) => setMovAmountInput(e.target.value)}
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm focus:outline focus:outline-2"
                />
              </div>
            </div>

            <div>
              <label htmlFor="mov-note" className="block text-xs font-semibold">
                Concepto o detalle
              </label>
              <input
                id="mov-note"
                type="text"
                value={movNoteInput}
                onChange={(e) => setMovNoteInput(e.target.value)}
                placeholder="Ej. Pago domiciliario o cambio"
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-xs focus:outline focus:outline-2"
              />
            </div>

            <button
              type="submit"
              className="rounded bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              Registrar movimiento
            </button>
          </form>
        </section>

        {/* Columna derecha: Resumen y cierre de turno */}
        <section aria-label="Arqueo y cierre de turno" className="space-y-4 md:col-span-6">
          <div className="space-y-2 rounded-lg border border-slate-300 bg-white p-4 text-xs">
            <h2 className="text-base font-semibold">Resumen del turno</h2>
            <p className="flex justify-between">
              <span>Base inicial:</span>
              <strong>${openingCash.toLocaleString("es-CO")}</strong>
            </p>
            <p className="flex justify-between">
              <span>Entradas de efectivo:</span>
              <strong>+${totalCashIn.toLocaleString("es-CO")}</strong>
            </p>
            <p className="flex justify-between">
              <span>Salidas de efectivo:</span>
              <strong>-${totalCashOut.toLocaleString("es-CO")}</strong>
            </p>
            <p className="flex justify-between border-t border-slate-200 pt-2 text-sm">
              <span>Efectivo esperado en caja:</span>
              <strong>${expectedCash.toLocaleString("es-CO")}</strong>
            </p>
          </div>

          <form
            onSubmit={handleCloseShift}
            noValidate
            className="space-y-3 rounded-lg border border-slate-300 bg-white p-4"
          >
            <h2 className="text-base font-semibold">Arqueo y cierre</h2>

            <div>
              <label htmlFor="counted-cash" className="block text-xs font-semibold">
                Efectivo contado físicamente
              </label>
              <input
                id="counted-cash"
                type="number"
                min="0"
                step="any"
                value={countedCashInput}
                onChange={(e) => setCountedCashInput(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm focus:outline focus:outline-2"
              />
            </div>

            <p className="text-xs text-slate-800">
              Diferencia (contado vs. esperado):{" "}
              <strong>
                {cashDifference >= 0 ? "+" : ""}${cashDifference.toLocaleString("es-CO")}
              </strong>
            </p>

            <button
              type="submit"
              disabled={!shiftOpen}
              className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              {shiftOpen ? "Cerrar turno y registrar arqueo" : "Turno ya cerrado"}
            </button>
          </form>

          {lastAuditEvent && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
              <p className="font-semibold">Último cierre auditado:</p>
              <p className="mt-1">{lastAuditEvent.summary}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}