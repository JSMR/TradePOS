"use client";

import React, { useState } from "react";
import { hasPermission, DEFAULT_ROLE_TEMPLATES } from "../../features/auth-rbac/permissions";
import {
  calculateLine,
  calculateDocumentTotals,
  CalculatedLine,
  TaxCategory,
} from "../../features/pos/remissionsAndSales";
import { resolveAvailableEmissionModes, EmissionMode } from "../../features/billing-co/emitter";
import { PrintReceiptActions } from "../../components/PrintReceiptActions";

type CatalogItem = {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  unitPrice: number;
  unitCost: number;
  taxCategory: TaxCategory;
  taxRate: number;
  trackStock: boolean;
  availableStock: number;
};

// Catálogo de ejemplo para probar la interfaz localmente antes de conectar la BD
const DEMO_CATALOG: CatalogItem[] = [
  {
    id: "item-1",
    sku: "ARR-001",
    barcode: "7701234567890",
    name: "Arroz Blanco 1 kg",
    unitPrice: 4500,
    unitCost: 3400,
    taxCategory: "EXEMPT",
    taxRate: 0,
    trackStock: true,
    availableStock: 24,
  },
  {
    id: "item-2",
    sku: "ACE-002",
    barcode: "7709876543210",
    name: "Aceite Vegetal 900 ml",
    unitPrice: 9800,
    unitCost: 7900,
    taxCategory: "IVA",
    taxRate: 19,
    trackStock: true,
    availableStock: 12,
  },
  {
    id: "item-3",
    sku: "SRV-001",
    barcode: "SRV001",
    name: "Servicio de Domicilio / Entrega",
    unitPrice: 5000,
    unitCost: 0,
    taxCategory: "EXCLUDED",
    taxRate: 0,
    trackStock: false,
    availableStock: 0,
  },
];

export default function PosPage() {
  // Simulación de rol activo (en producción viene de tenant_members + roles)
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const availableModes = resolveAvailableEmissionModes({
    dianStatus: "disabled",
    hasActiveNumbering: false,
    providerConfigured: false,
  });

  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<CalculatedLine[]>([]);
  const [emissionMode, setEmissionMode] = useState<EmissionMode>("internal_ticket");
  const [customerName, setCustomerName] = useState("");
  const [customerDoc, setCustomerDoc] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer" | "card">("cash");
  const [lastIssuedDoc, setLastIssuedDoc] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const filteredCatalog = DEMO_CATALOG.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.barcode.toLowerCase().includes(q)
    );
  });

  const addItem = (item: CatalogItem) => {
    setStatusMessage(null);
    setLines((prev) => {
      const existing = prev.find((l) => l.itemId === item.id);
      const nextQty = existing ? existing.quantity + 1 : 1;

      if (item.trackStock && nextQty > item.availableStock) {
        setStatusMessage(`Stock disponible insuficiente para "${item.name}".`);
        return prev;
      }

      const updatedLine = calculateLine(
        {
          itemId: item.id,
          description: item.name,
          quantity: nextQty,
          unitPrice: item.unitPrice,
          unitCostSnapshot: item.unitCost,
          taxCategory: item.taxCategory,
          taxRate: item.taxRate,
          discountAmount: existing?.discountAmount ?? 0,
          trackStock: item.trackStock,
        },
        hasPermission(permissions, "can_apply_discount")
      );

      if (existing) {
        return prev.map((l) => (l.itemId === item.id ? updatedLine : l));
      }
      return [...prev, updatedLine];
    });
  };

  const removeItem = (itemId: string) => {
    setLines((prev) => prev.filter((l) => l.itemId !== itemId));
  };

  const totals = calculateDocumentTotals(lines);

  const handleEmitDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) {
      setStatusMessage("Agrega al menos un producto o servicio antes de emitir.");
      return;
    }

    if (emissionMode === "internal_remission" && !hasPermission(permissions, "can_issue_remission")) {
      setStatusMessage("Tu rol no tiene permiso para emitir remisiones.");
      return;
    }

    if (emissionMode !== "internal_remission" && !hasPermission(permissions, "can_sell")) {
      setStatusMessage("Tu rol no tiene permiso para registrar ventas.");
      return;
    }

    const prefix = emissionMode === "internal_remission" ? "REM" : "DOC";
    const generatedNumber = `${prefix}-${Date.now().toString().slice(-6)}`;
    setLastIssuedDoc(generatedNumber);
    setLines([]);
    setStatusMessage(
      emissionMode === "internal_remission"
        ? `Remisión ${generatedNumber} registrada (stock reservado, documento operativo interno).`
        : `Comprobante ${generatedNumber} emitido correctamente.`
    );
  };

  return (
    <main className="mx-auto max-w-6xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Caja, Remisiones y Ventas</h1>
          <p className="text-xs text-slate-700">
            Modo fiscal DIAN: Inactivo (usando comprobantes internos y remisiones)
          </p>
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Columna izquierda: Catálogo y búsqueda rápida */}
        <section aria-label="Catálogo de productos y servicios" className="md:col-span-7">
          <label htmlFor="pos-search" className="block text-sm font-semibold">
            Buscar por código de barras, SKU o nombre
          </label>
          <input
            id="pos-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Escanea código o escribe nombre..."
            className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-offset-2"
          />

          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {filteredCatalog.map((item) => (
              <li key={item.id} className="rounded border border-slate-300 bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-slate-700">
                      SKU: {item.sku} · {item.trackStock ? `Disp: ${item.availableStock}` : "Servicio"}
                    </p>
                    {hasPermission(permissions, "can_view_cost") && item.trackStock && (
                      <p className="text-xs text-slate-600">Costo: ${item.unitCost.toLocaleString("es-CO")}</p>
                    )}
                  </div>
                  <span className="text-sm font-bold">${item.unitPrice.toLocaleString("es-CO")}</span>
                </div>

                <button
                  type="button"
                  onClick={() => addItem(item)}
                  className="mt-2 w-full rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
                >
                  Agregar
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Columna derecha: Carrito, datos mínimos y emisión */}
        <section aria-label="Detalle del documento" className="rounded-lg border border-slate-300 bg-white p-4 md:col-span-5">
          <form onSubmit={handleEmitDocument}>
            <label htmlFor="emission-mode" className="block text-sm font-semibold">
              Tipo de documento
            </label>
            <select
              id="emission-mode"
              value={emissionMode}
              onChange={(e) => setEmissionMode(e.target.value as EmissionMode)}
              className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-offset-2"
            >
              {availableModes.includes("internal_ticket") && (
                <option value="internal_ticket">Comprobante interno de venta</option>
              )}
              {availableModes.includes("internal_remission") && (
                <option value="internal_remission">Remisión / Orden interna (reserva stock)</option>
              )}
              {availableModes.includes("electronic_dian") && (
                <option value="electronic_dian">Documento Electrónico DIAN (POS / Factura)</option>
              )}
            </select>

            <div className="mt-3">
              <h2 className="text-sm font-semibold">Ítems ({lines.length})</h2>
              {lines.length === 0 ? (
                <p className="mt-1 text-xs text-slate-700">Aún no hay ítems en este documento.</p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-200 text-xs">
                  {lines.map((l) => (
                    <li key={l.itemId} className="flex items-center justify-between gap-2 py-2">
                      <div>
                        <p className="font-medium">{l.description}</p>
                        <p className="text-slate-700">
                          {l.quantity} x ${l.unitPrice.toLocaleString("es-CO")} (Imp: ${l.lineTax.toLocaleString("es-CO")})
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">${l.lineTotal.toLocaleString("es-CO")}</span>
                        <button
                          type="button"
                          onClick={() => removeItem(l.itemId)}
                          aria-label={`Quitar ${l.description}`}
                          className="rounded border border-slate-400 px-2 py-0.5 text-xs hover:bg-slate-100 focus:outline focus:outline-2"
                        >
                          Quitar
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Datos mínimos del comprador (sin exigir RUT ni campos innecesarios) */}
            <fieldset className="mt-4 border-t border-slate-200 pt-3">
              <legend className="text-xs font-semibold text-slate-800">
                Datos del comprador (opcional en venta general; no se exige RUT)
              </legend>
              <div className="mt-2 grid gap-2">
                <input
                  type="text"
                  aria-label="Nombre o razón social del comprador"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nombre o razón social (opcional)"
                  className="rounded border border-slate-400 px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                />
                <input
                  type="text"
                  aria-label="Número de identificación del comprador"
                  value={customerDoc}
                  onChange={(e) => setCustomerDoc(e.target.value)}
                  placeholder="CC / NIT / CE (opcional)"
                  className="rounded border border-slate-400 px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                />
                <input
                  type="email"
                  aria-label="Correo electrónico para envío digital"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Correo solo si pide envío digital (opcional)"
                  className="rounded border border-slate-400 px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                />
              </div>
            </fieldset>

            {emissionMode !== "internal_remission" && (
              <div className="mt-3">
                <label htmlFor="payment-method" className="block text-xs font-semibold">
                  Medio de pago
                </label>
                <select
                  id="payment-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as "cash" | "transfer" | "card")}
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                >
                  <option value="cash">Efectivo</option>
                  <option value="transfer">Transferencia</option>
                  <option value="card">Tarjeta / Datáfono</option>
                </select>
              </div>
            )}

            <dl className="mt-4 space-y-1 border-t border-slate-300 pt-3 text-xs">
              <div className="flex justify-between">
                <dt>Subtotal:</dt>
                <dd>${totals.subtotal.toLocaleString("es-CO")}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Impuestos:</dt>
                <dd>${totals.taxTotal.toLocaleString("es-CO")}</dd>
              </div>
              <div className="flex justify-between text-sm font-bold">
                <dt>Total:</dt>
                <dd>${totals.grandTotal.toLocaleString("es-CO")}</dd>
              </div>
            </dl>

            <button
              type="submit"
              className="mt-4 w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              {emissionMode === "internal_remission" ? "Guardar remisión" : "Emitir documento"}
            </button>
          </form>

          {statusMessage && (
            <p role="status" className="mt-3 text-xs font-semibold text-slate-900">
              {statusMessage}
            </p>
          )}

          {lastIssuedDoc && (
            <div className="mt-3 border-t border-slate-200 pt-3">
              <PrintReceiptActions
                docNumber={lastIssuedDoc}
                onPrintThermal={() => window.print()}
                onDownloadPdf={() => window.print()}
              />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}