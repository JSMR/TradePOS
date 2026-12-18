"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DEFAULT_ROLE_TEMPLATES, hasPermission } from "../../features/auth-rbac/permissions";
import {
  DianConfigState,
  EmissionMode,
  processDocumentEmission,
  resolveAvailableEmissionModes,
} from "../../features/billing-co/emitter";
import { canFulfillQuantity, getAvailableStock, StockBalance } from "../../features/inventory/stock";
import { PrintReceiptActions } from "../../components/PrintReceiptActions";
import { sanitizeSingleLineText } from "../../features/shared/validators";
import {
  ActiveMembership,
  getActiveMembership,
  getCurrentSessionAndUser,
} from "../../lib/authSession";
import {
  createPosDocument,
  fetchPosCatalog,
  LivePosProduct,
} from "../../lib/posService";
import { getSupabaseClient } from "../../lib/supabaseClient";

type CatalogProduct = {
  id: string; // item_id
  balanceId?: string;
  tenantId?: string;
  branchId?: string;
  sku: string;
  name: string;
  unitPrice: number;
  unitCost: number;
  taxCategory: "IVA" | "INC" | "EXEMPT" | "EXCLUDED";
  taxRate: number; // decimal para cálculo UI (ej. 0.19) o porcentaje convertido
  trackStock: boolean;
  balance: StockBalance;
};

type CartLine = {
  product: CatalogProduct;
  quantity: number;
};

const INITIAL_CATALOG: CatalogProduct[] = [
  {
    id: "prod-1",
    sku: "ARR-1KG",
    name: "Arroz Blanco 1 kg",
    unitPrice: 4500,
    unitCost: 3400,
    taxCategory: "EXEMPT",
    taxRate: 0,
    trackStock: true,
    balance: { quantityOnHand: 24, quantityReserved: 2 },
  },
  {
    id: "prod-2",
    sku: "ACE-900ML",
    name: "Aceite Vegetal 900 ml",
    unitPrice: 10000,
    unitCost: 7800,
    taxCategory: "IVA",
    taxRate: 0.19,
    trackStock: true,
    balance: { quantityOnHand: 18, quantityReserved: 4 },
  },
  {
    id: "prod-3",
    sku: "CAM-ALG",
    name: "Camiseta Básica Algodón",
    unitPrice: 28000,
    unitCost: 18500,
    taxCategory: "IVA",
    taxRate: 0.19,
    trackStock: true,
    balance: { quantityOnHand: 8, quantityReserved: 2 },
  },
  {
    id: "prod-4",
    sku: "SRV-DOM",
    name: "Servicio de Domicilio Local",
    unitPrice: 7000,
    unitCost: 0,
    taxCategory: "EXEMPT",
    taxRate: 0,
    trackStock: false,
    balance: { quantityOnHand: 0, quantityReserved: 0 },
  },
];

const DEFAULT_DIAN_CONFIG: DianConfigState = {
  dianStatus: "disabled",
  hasActiveNumbering: false,
  providerConfigured: false,
};

function mapLiveCatalog(liveItems: LivePosProduct[]): CatalogProduct[] {
  return liveItems.map((item) => ({
    id: item.id,
    balanceId: item.balanceId,
    tenantId: item.tenantId,
    branchId: item.branchId,
    sku: item.sku,
    name: item.name,
    unitPrice: item.unitPrice,
    unitCost: item.unitCost,
    taxCategory: item.taxCategory,
    taxRate: item.taxRate > 1 ? item.taxRate / 100 : item.taxRate,
    trackStock: item.trackStock,
    balance: item.balance,
  }));
}

export default function PosPage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const canSell = hasPermission(permissions, "can_sell");
  const canIssueRemission = hasPermission(permissions, "can_issue_remission");
  const canIssueElectronic = hasPermission(permissions, "can_issue_electronic_doc");

  const [catalog, setCatalog] = useState<CatalogProduct[]>(INITIAL_CATALOG);
  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);
  const [loadingSession, setLoadingSession] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [emissionMode, setEmissionMode] = useState<EmissionMode>("internal_ticket");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer" | "card">("cash");
  const [lastDocNumber, setLastDocNumber] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const availableModes = resolveAvailableEmissionModes(DEFAULT_DIAN_CONFIG);

  const loadSessionAndCatalog = useCallback(async () => {
    setLoadingSession(true);
    setErrorMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsLiveMode(false);
      setMembership(null);
      setUserId(null);
      setCatalog(INITIAL_CATALOG);
      setLoadingSession(false);
      return;
    }

    const { user } = await getCurrentSessionAndUser();
    if (!user) {
      setIsLiveMode(false);
      setMembership(null);
      setUserId(null);
      setCatalog([]);
      setErrorMsg("Inicia sesión en el panel principal para operar el POS en vivo.");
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
      setCatalog([]);
      setErrorMsg(membershipError ?? "No se encontró una membresía activa.");
      setLoadingSession(false);
      return;
    }

    setMembership(activeMembership);
    setIsLiveMode(true);

    const { items, error: catalogError } = await fetchPosCatalog(
      activeMembership.tenant_id,
      activeMembership.default_branch_id
    );

    if (catalogError) {
      setErrorMsg(`Error cargando catálogo: ${catalogError}`);
      setCatalog([]);
    } else {
      setCatalog(mapLiveCatalog(items));
    }

    setLoadingSession(false);
  }, []);

  useEffect(() => {
    loadSessionAndCatalog();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      loadSessionAndCatalog();
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [loadSessionAndCatalog]);

  const filteredCatalog = catalog.filter((item) => {
    const q = sanitizeSingleLineText(searchQuery).toLowerCase();
    if (!q) return true;
    return item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);
  });

  const handleAddToCart = (product: CatalogProduct) => {
    setErrorMsg(null);
    setStatusMsg(null);

    const existing = cart.find((line) => line.product.id === product.id);
    const nextQty = (existing ? existing.quantity : 0) + 1;

    if (product.trackStock && !canFulfillQuantity(product.balance, nextQty)) {
      const available = getAvailableStock(product.balance);
      setErrorMsg(
        `Stock insuficiente para "${product.name}". Disponible real: ${available} und.`
      );
      return;
    }

    if (existing) {
      setCart((prev) =>
        prev.map((line) =>
          line.product.id === product.id ? { ...line, quantity: nextQty } : line
        )
      );
    } else {
      setCart((prev) => [...prev, { product, quantity: 1 }]);
    }
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((line) => line.product.id !== productId));
  };

  const subtotal = cart.reduce(
    (sum, line) => sum + line.product.unitPrice * line.quantity,
    0
  );
  const taxTotal = Math.round(
    cart.reduce(
      (sum, line) => sum + line.product.unitPrice * line.quantity * line.product.taxRate,
      0
    )
  );
  const grandTotal = subtotal + taxTotal;

  const handleEmitDocument = async () => {
    setErrorMsg(null);
    setStatusMsg(null);

    if (cart.length === 0) {
      setErrorMsg("Agrega al menos un producto o servicio antes de emitir.");
      return;
    }

    if (emissionMode === "internal_remission" && !canIssueRemission) {
      setErrorMsg("Tu rol no tiene permiso para emitir remisiones.");
      return;
    }

    if (emissionMode === "internal_ticket" && !canSell) {
      setErrorMsg("Tu rol no tiene permiso para registrar ventas.");
      return;
    }

    if (emissionMode === "electronic_dian" && (!canSell || !canIssueElectronic)) {
      setErrorMsg("Tu rol no tiene permiso para emitir documentos electrónicos.");
      return;
    }

    const emission = processDocumentEmission({
      mode: emissionMode,
      tenantId: membership?.tenant_id ?? "tenant-piloto",
      branchId: membership?.default_branch_id ?? "branch-principal",
      cashRegisterId: "cash-1",
      grandTotal,
      dianConfig: DEFAULT_DIAN_CONFIG,
    });

    if (!emission.ok) {
      setErrorMsg(emission.reason);
      return;
    }

    if (isLiveMode) {
      if (!membership) {
        setErrorMsg("No hay membresía activa para guardar el documento.");
        return;
      }

      const targetBranchId =
        cart[0]?.product.branchId ?? membership.default_branch_id ?? "";
      if (!targetBranchId) {
        setErrorMsg("No se encontró una sede activa para emitir el documento.");
        return;
      }

      const liveLines = cart.map((line) => {
        const taxRatePercent =
          line.product.taxRate <= 1 ? line.product.taxRate * 100 : line.product.taxRate;

        const liveProduct: LivePosProduct = {
          id: line.product.id,
          balanceId: line.product.balanceId ?? "",
          tenantId: line.product.tenantId ?? membership.tenant_id,
          branchId: line.product.branchId ?? targetBranchId,
          sku: line.product.sku,
          barcode: "",
          name: line.product.name,
          unitPrice: line.product.unitPrice,
          unitCost: line.product.unitCost,
          taxCategory: line.product.taxCategory,
          taxRate: taxRatePercent,
          trackStock: line.product.trackStock,
          balance: line.product.balance,
        };

        return {
          product: liveProduct,
          quantity: line.quantity,
          discountAmount: 0,
        };
      });

      setSubmitting(true);
      const { docLabel, error } = await createPosDocument({
        tenantId: membership.tenant_id,
        branchId: targetBranchId,
        userId,
        docKind: emissionMode === "internal_remission" ? "remission" : "internal_ticket",
        paymentMethod,
        lines: liveLines,
      });
      setSubmitting(false);

      if (error) {
        setErrorMsg(`No se pudo guardar en Supabase: ${error}`);
        return;
      }

      const { items: refreshedItems, error: refreshError } = await fetchPosCatalog(
        membership.tenant_id,
        membership.default_branch_id
      );

      if (refreshError) {
        setErrorMsg(`Documento guardado, pero falló al refrescar stock: ${refreshError}`);
      } else {
        setCatalog(mapLiveCatalog(refreshedItems));
      }

      setLastDocNumber(docLabel ?? "DOC");
      setCart([]);
      setStatusMsg(`${docLabel}: ${emission.message} (persistido en Supabase).`);
      return;
    }

    // Modo local sin Supabase
    setCatalog((prev) =>
      prev.map((item) => {
        const line = cart.find((c) => c.product.id === item.id);
        if (!line || !item.trackStock) return item;

        if (emissionMode === "internal_remission") {
          return {
            ...item,
            balance: {
              ...item.balance,
              quantityReserved: item.balance.quantityReserved + line.quantity,
            },
          };
        }

        return {
          ...item,
          balance: {
            ...item.balance,
            quantityOnHand: Math.max(0, item.balance.quantityOnHand - line.quantity),
          },
        };
      })
    );

    const prefix = emissionMode === "internal_remission" ? "REM" : "POS";
    const generatedCode = `${prefix}-${String(Date.now()).slice(-6)}`;

    setLastDocNumber(generatedCode);
    setCart([]);
    setStatusMsg(`${generatedCode}: ${emission.message}`);
  };

  return (
    <main className="mx-auto max-w-6xl p-4 text-slate-900">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
        <div>
          <h1 className="text-xl font-bold">TradePOS — Punto de Venta y Remisiones</h1>
          <p className="text-xs text-slate-700">
            Selecciona productos, elige comprobante interno o remisión operativa y genera el
            soporte de entrega.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`rounded px-2.5 py-1 font-semibold ${
              isLiveMode ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-800"
            }`}
          >
            {loadingSession
              ? "Verificando sesión..."
              : isLiveMode
                ? `Supabase activo · ${membership?.tenant_name ?? "Comercio"}`
                : "Modo local / sin sesión activa"}
          </span>

          <span className="rounded border border-slate-300 bg-slate-50 px-3 py-1 font-medium text-slate-800">
            DIAN:{" "}
            <strong>
              {availableModes.includes("electronic_dian") ? "Activa" : "Desactivada"}
            </strong>
          </span>
        </div>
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
        {/* Catálogo de productos */}
        <section aria-label="Catálogo disponible" className="space-y-3 lg:col-span-7">
          <div>
            <label htmlFor="pos-search" className="block text-xs font-semibold">
              Buscar por nombre o código SKU
            </label>
            <input
              id="pos-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ej. Arroz, Aceite, Camiseta..."
              className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-1.5 text-sm focus:outline focus:outline-2"
            />
          </div>

          {filteredCatalog.length === 0 ? (
            <p className="rounded-lg border border-slate-300 bg-white p-4 text-xs text-slate-600">
              {loadingSession
                ? "Cargando catálogo..."
                : "No hay productos disponibles para mostrar."}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredCatalog.map((item) => {
                const available = item.trackStock ? getAvailableStock(item.balance) : null;
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-lg border border-slate-300 bg-white p-3.5"
                  >
                    <div>
                      <p className="font-mono text-[11px] text-slate-600">{item.sku}</p>
                      <h2 className="text-sm font-bold">{item.name}</h2>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        ${item.unitPrice.toLocaleString("es-CO")}{" "}
                        <span className="text-xs font-normal text-slate-600">
                          {item.taxRate > 0
                            ? `(${item.taxCategory} ${Math.round(item.taxRate * 100)}%)`
                            : "(Exento / 0%)"}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-slate-700">
                        {available !== null
                          ? `Disponible: ${available} und (Reservado: ${item.balance.quantityReserved})`
                          : "Servicio sin límite de stock"}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleAddToCart(item)}
                      className="mt-3 rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
                    >
                      Agregar al pedido
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Resumen de venta / remisión */}
        <section aria-label="Detalle del documento" className="space-y-4 lg:col-span-5">
          <div className="rounded-lg border border-slate-300 bg-white p-4">
            <h2 className="text-base font-semibold">Detalle de operación</h2>

            {cart.length === 0 ? (
              <p className="mt-3 text-xs text-slate-600">
                Aún no hay ítems seleccionados. Agrega productos desde el catálogo.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-200 text-xs">
                {cart.map((line) => (
                  <li key={line.product.id} className="flex items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-semibold">{line.product.name}</p>
                      <p className="text-slate-700">
                        {line.quantity} x ${line.product.unitPrice.toLocaleString("es-CO")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        ${(line.product.unitPrice * line.quantity).toLocaleString("es-CO")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromCart(line.product.id)}
                        aria-label={`Quitar ${line.product.name}`}
                        className="rounded border border-slate-400 px-2 py-0.5 text-xs text-slate-800 hover:bg-slate-100 focus:outline focus:outline-2"
                      >
                        Quitar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 text-xs">
              <p className="flex justify-between">
                <span>Subtotal:</span>
                <span>${subtotal.toLocaleString("es-CO")}</span>
              </p>
              <p className="flex justify-between">
                <span>Impuestos estimados:</span>
                <span>${taxTotal.toLocaleString("es-CO")}</span>
              </p>
              <p className="flex justify-between text-sm font-bold">
                <span>Total:</span>
                <span>${grandTotal.toLocaleString("es-CO")}</span>
              </p>
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-200 pt-3">
              <div>
                <label htmlFor="emission-mode" className="block text-xs font-semibold">
                  Tipo de documento a generar
                </label>
                <select
                  id="emission-mode"
                  value={emissionMode}
                  onChange={(e) => setEmissionMode(e.target.value as EmissionMode)}
                  disabled={submitting}
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                >
                  <option value="internal_ticket">Comprobante interno de venta</option>
                  <option value="internal_remission">
                    Remisión operativa (reserva stock, sin emisión fiscal)
                  </option>
                  {availableModes.includes("electronic_dian") && (
                    <option value="electronic_dian">Documento electrónico / DEE POS</option>
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="payment-method" className="block text-xs font-semibold">
                  Medio de pago
                </label>
                <select
                  id="payment-method"
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as "cash" | "transfer" | "card")
                  }
                  disabled={submitting}
                  className="mt-1 w-full rounded border border-slate-400 bg-white px-2.5 py-1.5 text-xs focus:outline focus:outline-2"
                >
                  <option value="cash">Efectivo</option>
                  <option value="transfer">Transferencia / QR</option>
                  <option value="card">Tarjeta / Datáfono</option>
                </select>
              </div>

              <button
                type="button"
                disabled={submitting || cart.length === 0}
                onClick={handleEmitDocument}
                className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline focus:outline-2 focus:outline-offset-2"
              >
                {submitting ? "Emitiendo..." : "Confirmar y emitir documento"}
              </button>
            </div>
          </div>

          {lastDocNumber && (
            <div className="rounded-lg border border-slate-300 bg-slate-50 p-4">
              <PrintReceiptActions
                docNumber={lastDocNumber}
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