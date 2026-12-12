"use client";

import React, { useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../features/auth-rbac/permissions";
import { convertRemissionToSaleStock } from "../../features/pos/remissionsAndSales";
import { StockBalance } from "../../features/inventory/stock";

type PendingOrder = {
  id: string;
  code: string;
  channel: "pos" | "ecommerce" | "api" | "internal";
  customerLabel: string; // Solo nombre/identificador mínimo si aplica
  branchName: string;
  status: "remission" | "converted";
  total: number;
  itemsSummary: string;
  reservedQty: number;
  trackStock: boolean;
  sampleBalance: StockBalance;
};

const INITIAL_ORDERS: PendingOrder[] = [
  {
    id: "rem-101",
    code: "REM-000101",
    channel: "internal",
    customerLabel: "Pedido mostrador / apartado",
    branchName: "Puesto Principal",
    status: "remission",
    total: 49000,
    itemsSummary: "Arroz Blanco 1 kg (x2), Aceite Vegetal 900 ml (x4)",
    reservedQty: 6,
    trackStock: true,
    sampleBalance: { quantityOnHand: 24, quantityReserved: 6 },
  },
  {
    id: "rem-102",
    code: "WEB-88412",
    channel: "ecommerce",
    customerLabel: "Comprador tienda web",
    branchName: "Puesto Principal",
    status: "remission",
    total: 35000,
    itemsSummary: "Camiseta Básica Algodón (x1), Servicio de Domicilio (x1)",
    reservedQty: 1,
    trackStock: true,
    sampleBalance: { quantityOnHand: 8, quantityReserved: 2 },
  },
];

export default function RemisionesPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canSell = hasPermission(permissions, "can_sell");
  const canIssueRemission = hasPermission(permissions, "can_issue_remission");

  const [orders, setOrders] = useState<PendingOrder[]>(INITIAL_ORDERS);
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const visibleOrders = orders.filter((o) =>
    channelFilter === "all" ? true : o.channel === channelFilter
  );

  const handleConvertToSale = (orderId: string) => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!canSell) {
      setErrorMessage("Tu rol no tiene permiso para convertir remisiones en ventas.");
      return;
    }

    const target = orders.find((o) => o.id === orderId);
    if (!target) return;

    if (target.status === "converted") {
      setErrorMessage(`La remisión ${target.code} ya fue convertida anteriormente.`);
      return;
    }

    const stockCheck = convertRemissionToSaleStock(
      target.sampleBalance,
      target.reservedQty,
      target.trackStock
    );

    if (!stockCheck.ok) {
      setErrorMessage(stockCheck.reason);
      return;
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: "converted",
              sampleBalance: stockCheck.nextBalance,
            }
          : o
      )
    );

    setStatusMessage(
      `Remisión ${target.code} convertida a venta: reserva liberada y stock físico descontado.`
    );
  };

  return (
    <main className="mx-auto max-w-5xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Remisiones y Pedidos</h1>
          <p className="text-xs text-slate-700">
            Control operativo de remisiones internas y pedidos digitales. Las remisiones no reemplazan
            documentos fiscales DIAN.
          </p>
        </div>

        <div>
          <label htmlFor="channel-filter" className="mr-2 text-xs font-semibold">
            Canal:
          </label>
          <select
            id="channel-filter"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
          >
            <option value="all">Todos</option>
            <option value="internal">Remisiones internas / mostrador</option>
            <option value="ecommerce">Tienda online / API</option>
          </select>
        </div>
      </header>

      {!canIssueRemission && !canSell && (
        <p role="alert" className="mb-4 text-xs font-semibold text-red-800">
          Tu rol actual no tiene permisos habilitados para remisiones ni ventas.
        </p>
      )}

      {errorMessage && (
        <p role="alert" className="mb-4 text-xs font-semibold text-red-800">
          {errorMessage}
        </p>
      )}
      {statusMessage && (
        <p role="status" className="mb-4 text-xs font-semibold text-emerald-900">
          {statusMessage}
        </p>
      )}

      <ul className="space-y-3">
        {visibleOrders.map((order) => (
          <li
            key={order.id}
            className="rounded-lg border border-slate-300 bg-white p-4 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">{order.code}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                    Canal: {order.channel}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      order.status === "converted"
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {order.status === "converted" ? "Convertida a venta" : "Pendiente / Reservada"}
                  </span>
                </div>

                <p className="text-xs text-slate-800">
                  <strong>Referencia:</strong> {order.customerLabel} · <strong>Sede:</strong>{" "}
                  {order.branchName}
                </p>
                <p className="text-xs text-slate-700">{order.itemsSummary}</p>
                <p className="text-xs text-slate-700">
                  Stock en ejemplo — Físico: {order.sampleBalance.quantityOnHand} | Reservado:{" "}
                  {order.sampleBalance.quantityReserved}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <span className="text-base font-bold">
                  ${order.total.toLocaleString("es-CO")}
                </span>

                {order.status === "remission" ? (
                  <button
                    type="button"
                    onClick={() => handleConvertToSale(order.id)}
                    className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
                  >
                    Convertir a venta
                  </button>
                ) : (
                  <span className="text-xs font-medium text-emerald-900">Completada</span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}