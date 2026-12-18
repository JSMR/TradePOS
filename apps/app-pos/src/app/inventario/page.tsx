"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../features/auth-rbac/permissions";
import { getAvailableStock, StockBalance } from "../../features/inventory/stock";
import {
  ActiveMembership,
  getActiveMembership,
  getCurrentSessionAndUser,
} from "../../lib/authSession";
import {
  fetchTenantInventory,
  LiveInventoryRow,
  registerInventoryMovement,
} from "../../lib/inventoryService";
import { getSupabaseClient } from "../../lib/supabaseClient";

type MovementKind = "purchase_in" | "transfer_out" | "waste_loss";

type InventoryRow = {
  id: string;
  balanceId?: string;
  tenantId?: string;
  branchId?: string;
  itemId?: string;
  sku: string;
  name: string;
  itemType: "goods" | "service" | "combo";
  branchName: string;
  balance: StockBalance;
  minStock: number;
  unitCost: number;
  trackLotExpiry: boolean;
};

const DEMO_INVENTORY: InventoryRow[] = [
  {
    id: "inv-1",
    sku: "ARR-001",
    name: "Arroz Blanco 1 kg",
    itemType: "goods",
    branchName: "Puesto Principal",
    balance: { quantityOnHand: 30, quantityReserved: 6 },
    minStock: 10,
    unitCost: 3400,
    trackLotExpiry: true,
  },
  {
    id: "inv-2",
    sku: "CAM-014",
    name: "Camiseta Básica Algodón",
    itemType: "goods",
    branchName: "Puesto Principal",
    balance: { quantityOnHand: 8, quantityReserved: 2 },
    minStock: 6,
    unitCost: 18500,
    trackLotExpiry: false,
  },
  {
    id: "inv-3",
    sku: "SRV-001",
    name: "Servicio de Domicilio / Entrega",
    itemType: "service",
    branchName: "Puesto Principal",
    balance: { quantityOnHand: 0, quantityReserved: 0 },
    minStock: 0,
    unitCost: 0,
    trackLotExpiry: false,
  },
];

function mapLiveRows(liveRows: LiveInventoryRow[]): InventoryRow[] {
  return liveRows.map((row) => ({
    id: row.balanceId,
    balanceId: row.balanceId,
    tenantId: row.tenantId,
    branchId: row.branchId,
    itemId: row.itemId,
    sku: row.sku,
    name: row.name,
    itemType: row.itemType,
    branchName: row.branchName,
    balance: row.balance,
    minStock: row.minStock,
    unitCost: row.unitCost,
    trackLotExpiry: row.trackLotExpiry,
  }));
}

export default function InventarioPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canManage = hasPermission(permissions, "can_manage_inventory");
  const canViewCost = hasPermission(permissions, "can_view_cost");

  const [rows, setRows] = useState<InventoryRow[]>(DEMO_INVENTORY);
  const [selectedId, setSelectedId] = useState<string>(DEMO_INVENTORY[0].id);
  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);
  const [loadingSession, setLoadingSession] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [movementKind, setMovementKind] = useState<MovementKind>("purchase_in");
  const [quantity, setQuantity] = useState<string>("1");
  const [lotCode, setLotCode] = useState<string>("");
  const [expiresOn, setExpiresOn] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSessionAndInventory = useCallback(async () => {
    setLoadingSession(true);
    setErrorMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsLiveMode(false);
      setMembership(null);
      setUserId(null);
      setRows(DEMO_INVENTORY);
      setLoadingSession(false);
      return;
    }

    const { user } = await getCurrentSessionAndUser();
    if (!user) {
      setIsLiveMode(false);
      setMembership(null);
      setUserId(null);
      setRows([]);
      setErrorMsg("Inicia sesión en el panel principal para consultar el inventario en vivo.");
      setLoadingSession(false);
      return;
    }

    setUserId(user.id);
    const { membership: activeMembership, error: membershipError } = await getActiveMembership(
      user.id
    );

    if (membershipError || !activeMembership) {
      setIsLiveMode(false);
      setMembership(null);
      setRows([]);
      setErrorMsg(membershipError ?? "No se encontró una membresía activa.");
      setLoadingSession(false);
      return;
    }

    setMembership(activeMembership);
    setIsLiveMode(true);

    const { rows: liveRows, error: inventoryError } = await fetchTenantInventory(
      activeMembership.tenant_id
    );

    if (inventoryError) {
      setErrorMsg(`Error cargando inventario: ${inventoryError}`);
      setRows([]);
    } else {
      const mapped = mapLiveRows(liveRows);
      setRows(mapped);
      if (mapped.length > 0) {
        setSelectedId((prev) => (mapped.some((r) => r.id === prev) ? prev : mapped[0].id));
      }
    }

    setLoadingSession(false);
  }, []);

  useEffect(() => {
    loadSessionAndInventory();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      loadSessionAndInventory();
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [loadSessionAndInventory]);

  const selectedRow = rows.find((r) => r.id === selectedId) ?? rows[0];

  const handleRegisterMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);

    if (!canManage) {
      setErrorMsg("Tu rol no tiene permiso para modificar el inventario.");
      return;
    }

    if (!selectedRow) {
      setErrorMsg("Selecciona un ítem válido para registrar el movimiento.");
      return;
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setErrorMsg("Ingresa una cantidad mayor a cero.");
      return;
    }

    if (selectedRow.itemType === "service") {
      setErrorMsg("Los ítems marcados como servicio no descuentan ni acumulan stock físico.");
      return;
    }

    const available = getAvailableStock(selectedRow.balance);
    if ((movementKind === "transfer_out" || movementKind === "waste_loss") && qty > available) {
      setErrorMsg(
        `No hay suficiente stock disponible (${available}) para realizar este movimiento.`
      );
      return;
    }

    if (isLiveMode) {
      if (!membership || !selectedRow.balanceId || !selectedRow.itemId) {
        setErrorMsg("Faltan datos de membresía o saldo para guardar en Supabase.");
        return;
      }

      setSubmitting(true);
      const { error } = await registerInventoryMovement({
        tenantId: membership.tenant_id,
        branchId: selectedRow.branchId ?? membership.default_branch_id ?? "",
        balanceId: selectedRow.balanceId,
        itemId: selectedRow.itemId,
        movementType: movementKind,
        quantity: qty,
        unitCost: selectedRow.unitCost,
        currentOnHand: selectedRow.balance.quantityOnHand,
        lotCode,
        expiresOn,
        notes,
        userId: userId ?? undefined,
      });
      setSubmitting(false);

      if (error) {
        setErrorMsg(`No se pudo guardar el movimiento: ${error}`);
        return;
      }

      const { rows: refreshedRows, error: refreshError } = await fetchTenantInventory(
        membership.tenant_id
      );
      if (refreshError) {
        setErrorMsg(`Movimiento guardado, pero falló al refrescar: ${refreshError}`);
      } else {
        setRows(mapLiveRows(refreshedRows));
      }

      setFeedback(
        `Movimiento (${movementKind}) guardado en Supabase para "${selectedRow.name}" por ${qty} unidades.`
      );
    } else {
      setRows((prev) =>
        prev.map((row) => {
          if (row.id !== selectedRow.id) return row;
          const deltaOnHand = movementKind === "purchase_in" ? qty : -qty;
          return {
            ...row,
            balance: {
              quantityOnHand: Math.max(
                0,
                Number((row.balance.quantityOnHand + deltaOnHand).toFixed(3))
              ),
              quantityReserved: row.balance.quantityReserved,
            },
          };
        })
      );

      setFeedback(
        `Movimiento (${movementKind}) registrado en modo local para "${selectedRow.name}" por ${qty} unidades.`
      );
    }

    setQuantity("1");
    setLotCode("");
    setExpiresOn("");
    setNotes("");
  };

  return (
    <main className="mx-auto max-w-6xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Inventario, Sedes y Mermas</h1>
          <p className="text-xs text-slate-700">
            Control de existencias, reservas por remisión, traslados y bajas por vencimiento o daño.
          </p>
        </div>

        <div className="text-right text-xs">
          <span
            className={`inline-block rounded px-2.5 py-1 font-semibold ${
              isLiveMode ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-800"
            }`}
          >
            {loadingSession
              ? "Verificando sesión..."
              : isLiveMode
                ? `Supabase activo · ${membership?.tenant_name ?? "Comercio"}`
                : "Modo local / sin sesión activa"}
          </span>
        </div>
      </header>

      {errorMsg && (
        <p role="alert" className="mb-4 text-xs font-semibold text-red-800">
          {errorMsg}
        </p>
      )}
      {feedback && (
        <p role="status" className="mb-4 text-xs font-semibold text-emerald-900">
          {feedback}
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-12">
        {/* Tabla de existencias */}
        <section aria-label="Existencias por ítem" className="overflow-x-auto md:col-span-7">
          <table className="w-full border-collapse border border-slate-300 bg-white text-left text-xs">
            <thead className="bg-slate-100">
              <tr>
                <th className="border border-slate-300 p-2">Ítem / SKU</th>
                <th className="border border-slate-300 p-2">Sede</th>
                <th className="border border-slate-300 p-2">Físico</th>
                <th className="border border-slate-300 p-2">Reservado</th>
                <th className="border border-slate-300 p-2">Disponible</th>
                {canViewCost && <th className="border border-slate-300 p-2">Costo unit.</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={canViewCost ? 6 : 5}
                    className="border border-slate-300 p-4 text-center text-slate-600"
                  >
                    {loadingSession
                      ? "Cargando existencias..."
                      : "No hay existencias registradas para este comercio."}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const available = getAvailableStock(row.balance);
                  const isLow = row.itemType === "goods" && available <= row.minStock;

                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedId(row.id)}
                      className={`cursor-pointer hover:bg-slate-50 ${
                        selectedRow && row.id === selectedRow.id ? "bg-slate-100" : ""
                      }`}
                    >
                      <td className="border border-slate-300 p-2">
                        <p className="font-semibold">{row.name}</p>
                        <p className="text-slate-600">{row.sku}</p>
                        {isLow && (
                          <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">
                            Stock bajo (mín. {row.minStock})
                          </span>
                        )}
                      </td>
                      <td className="border border-slate-300 p-2">{row.branchName}</td>
                      <td className="border border-slate-300 p-2">{row.balance.quantityOnHand}</td>
                      <td className="border border-slate-300 p-2">{row.balance.quantityReserved}</td>
                      <td className="border border-slate-300 p-2 font-semibold">{available}</td>
                      {canViewCost && (
                        <td className="border border-slate-300 p-2">
                          ${row.unitCost.toLocaleString("es-CO")}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </section>

        {/* Formulario de movimiento */}
        <section
          aria-label="Registrar movimiento de inventario"
          className="rounded-lg border border-slate-300 bg-white p-4 md:col-span-5"
        >
          <form onSubmit={handleRegisterMovement} noValidate className="space-y-3">
            <h2 className="text-base font-semibold">Registrar movimiento</h2>

            <div>
              <label htmlFor="inv-item-select" className="block text-xs font-semibold">
                Ítem seleccionado
              </label>
              <select
                id="inv-item-select"
                value={selectedRow?.id ?? ""}
                onChange={(e) => setSelectedId(e.target.value)}
                disabled={rows.length === 0 || submitting}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-2 text-xs focus:outline focus:outline-2"
              >
                {rows.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.sku})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inv-movement-kind" className="block text-xs font-semibold">
                Tipo de movimiento
              </label>
              <select
                id="inv-movement-kind"
                value={movementKind}
                onChange={(e) => setMovementKind(e.target.value as MovementKind)}
                disabled={submitting}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-2 text-xs focus:outline focus:outline-2"
              >
                <option value="purchase_in">Entrada por compra / abastecimiento</option>
                <option value="transfer_out">Salida por traslado a otra sede</option>
                <option value="waste_loss">Merma / daño / vencimiento</option>
              </select>
            </div>

            <div>
              <label htmlFor="inv-qty" className="block text-xs font-semibold">
                Cantidad
              </label>
              <input
                id="inv-qty"
                type="number"
                min="0.001"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={submitting}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-2 text-xs focus:outline focus:outline-2"
              />
            </div>

            {selectedRow?.trackLotExpiry && (
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="inv-lot" className="block text-xs font-semibold">
                    Lote (opcional)
                  </label>
                  <input
                    id="inv-lot"
                    type="text"
                    value={lotCode}
                    onChange={(e) => setLotCode(e.target.value)}
                    disabled={submitting}
                    className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                  />
                </div>
                <div>
                  <label htmlFor="inv-expiry" className="block text-xs font-semibold">
                    Vencimiento (opcional)
                  </label>
                  <input
                    id="inv-expiry"
                    type="date"
                    value={expiresOn}
                    onChange={(e) => setExpiresOn(e.target.value)}
                    disabled={submitting}
                    className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="inv-notes" className="block text-xs font-semibold">
                Motivo / observación (opcional)
              </label>
              <input
                id="inv-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={submitting}
                placeholder="Ej. Factura proveedor, producto averiado..."
                className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
              />
            </div>

            <button
              type="submit"
              disabled={rows.length === 0 || submitting}
              className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              {submitting ? "Guardando..." : "Guardar movimiento"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}