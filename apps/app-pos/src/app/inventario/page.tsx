"use client";

import React, { useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../features/auth-rbac/permissions";
import { getAvailableStock, StockBalance } from "../../features/inventory/stock";
import { parsePositiveNumber, sanitizeSingleLineText } from "../../features/shared/validators";

type InventoryItemRow = {
  id: string;
  sku: string;
  name: string;
  branchName: string;
  unitLabel: string;
  trackStock: boolean;
  balance: StockBalance;
};

type MovementKind = "purchase_in" | "shrinkage_out" | "count_set";

const INITIAL_ITEMS: InventoryItemRow[] = [
  {
    id: "item-1",
    sku: "ARR-1KG",
    name: "Arroz Blanco 1 kg",
    branchName: "Puesto Principal",
    unitLabel: "und",
    trackStock: true,
    balance: { quantityOnHand: 24, quantityReserved: 2 },
  },
  {
    id: "item-2",
    sku: "ACE-900ML",
    name: "Aceite Vegetal 900 ml",
    branchName: "Puesto Principal",
    unitLabel: "und",
    trackStock: true,
    balance: { quantityOnHand: 18, quantityReserved: 4 },
  },
  {
    id: "item-3",
    sku: "SRV-DOM",
    name: "Servicio de Domicilio Local",
    branchName: "Puesto Principal",
    unitLabel: "serv",
    trackStock: false,
    balance: { quantityOnHand: 0, quantityReserved: 0 },
  },
];

export default function InventarioPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canManageInventory = hasPermission(permissions, "can_manage_inventory");

  const [items, setItems] = useState<InventoryItemRow[]>(INITIAL_ITEMS);
  const [selectedItemId, setSelectedItemId] = useState<string>(INITIAL_ITEMS[0].id);
  const [movementKind, setMovementKind] = useState<MovementKind>("purchase_in");
  const [quantityInput, setQuantityInput] = useState<string>("5");
  const [reasonNote, setReasonNote] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleRegisterMovement = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!canManageInventory) {
      setErrorMsg("Tu rol no tiene permiso para registrar movimientos de inventario.");
      return;
    }

    const parsedQty = parsePositiveNumber(quantityInput);
    if (parsedQty === null) {
      setErrorMsg("Ingresa una cantidad válida mayor que cero.");
      return;
    }

    const cleanReason = sanitizeSingleLineText(reasonNote);
    const target = items.find((i) => i.id === selectedItemId);
    if (!target) return;

    if (!target.trackStock) {
      setErrorMsg(`"${target.name}" está marcado sin control de stock físico.`);
      return;
    }

    let nextOnHand = target.balance.quantityOnHand;

    if (movementKind === "purchase_in") {
      nextOnHand = target.balance.quantityOnHand + parsedQty;
    } else if (movementKind === "shrinkage_out") {
      nextOnHand = target.balance.quantityOnHand - parsedQty;
      if (nextOnHand < 0) {
        setErrorMsg("La salida o merma supera las existencias físicas actuales.");
        return;
      }
      if (nextOnHand < target.balance.quantityReserved) {
        setErrorMsg(
          `No puedes reducir el stock físico (${nextOnHand}) por debajo de lo reservado (${target.balance.quantityReserved}).`
        );
        return;
      }
    } else if (movementKind === "count_set") {
      if (parsedQty < target.balance.quantityReserved) {
        setErrorMsg(
          `El conteo físico (${parsedQty}) no puede ser menor que las unidades reservadas (${target.balance.quantityReserved}).`
        );
        return;
      }
      nextOnHand = parsedQty;
    }

    setItems((prev) =>
      prev.map((row) =>
        row.id === target.id
          ? {
              ...row,
              balance: {
                ...row.balance,
                quantityOnHand: nextOnHand,
              },
            }
          : row
      )
    );

    setReasonNote("");
    setStatusMsg(
      `Movimiento registrado en "${target.name}" (${target.sku}). Nuevo stock físico: ${nextOnHand} ${target.unitLabel}${cleanReason ? ` · Motivo: ${cleanReason}` : ""}.`
    );
  };

  return (
    <main className="mx-auto max-w-5xl p-4 text-slate-900">
      <header className="mb-4 border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold">TradePOS — Inventario y Movimientos</h1>
        <p className="text-xs text-slate-700">
          Consulta existencias físicas, unidades reservadas y disponibilidad real, y registra
          entradas, mermas o ajustes de conteo.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Formulario de movimiento */}
        <section aria-label="Registrar movimiento de inventario" className="md:col-span-5">
          <form
            onSubmit={handleRegisterMovement}
            noValidate
            className="space-y-3 rounded-lg border border-slate-300 bg-white p-4"
          >
            <h2 className="text-base font-semibold">Nuevo movimiento</h2>

            <div>
              <label htmlFor="inv-item" className="block text-xs font-semibold">
                Producto o ítem
              </label>
              <select
                id="inv-item"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-2 text-xs focus:outline focus:outline-2"
              >
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.sku} — {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inv-kind" className="block text-xs font-semibold">
                Tipo de movimiento
              </label>
              <select
                id="inv-kind"
                value={movementKind}
                onChange={(e) => setMovementKind(e.target.value as MovementKind)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-2 text-xs focus:outline focus:outline-2"
              >
                <option value="purchase_in">Entrada / Compra</option>
                <option value="shrinkage_out">Salida / Merma o daño</option>
                <option value="count_set">Ajuste por conteo físico</option>
              </select>
            </div>

            <div>
              <label htmlFor="inv-qty" className="block text-xs font-semibold">
                Cantidad
              </label>
              <input
                id="inv-qty"
                type="number"
                step="any"
                min="0"
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm focus:outline focus:outline-2"
              />
            </div>

            <div>
              <label htmlFor="inv-reason" className="block text-xs font-semibold">
                Nota o motivo (opcional)
              </label>
              <input
                id="inv-reason"
                type="text"
                value={reasonNote}
                onChange={(e) => setReasonNote(e.target.value)}
                placeholder="Ej. Reposición proveedor o unidad averiada"
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-xs focus:outline focus:outline-2"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              Aplicar movimiento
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

        {/* Tabla de existencias */}
        <section aria-label="Existencias por ítem" className="md:col-span-7">
          <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-300 bg-slate-100 text-slate-900">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">Ítem</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Sede</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Físico</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Reservado</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Disponible</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((item) => {
                  const available = item.trackStock ? getAvailableStock(item.balance) : null;
                  return (
                    <tr key={item.id}>
                      <td className="px-3 py-2">
                        <div className="font-semibold">{item.name}</div>
                        <div className="font-mono text-[11px] text-slate-600">{item.sku}</div>
                      </td>
                      <td className="px-3 py-2 text-slate-700">{item.branchName}</td>
                      <td className="px-3 py-2">
                        {item.trackStock
                          ? `${item.balance.quantityOnHand} ${item.unitLabel}`
                          : "Sin stock"}
                      </td>
                      <td className="px-3 py-2">
                        {item.trackStock
                          ? `${item.balance.quantityReserved} ${item.unitLabel}`
                          : "—"}
                      </td>
                      <td className="px-3 py-2 font-semibold">
                        {available !== null ? `${available} ${item.unitLabel}` : "Servicio"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}