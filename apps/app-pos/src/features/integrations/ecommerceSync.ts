import { StockBalance, getAvailableStock } from "../inventory/stock";

export type IncomingOrderItem = {
  sku?: string;
  barcode?: string;
  itemId?: string;
  variantId?: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
  taxCategory: "IVA" | "INC" | "EXEMPT" | "EXCLUDED";
  taxRate: number;
};

export type IncomingEcommerceOrder = {
  tenantId: string;
  branchId: string;
  externalOrderId: string;
  platform: "woocommerce" | "shopify" | "custom_web" | string;
  customer?: {
    fullName?: string;
    docType?: string;
    docNumber?: string;
    email?: string; // Solo si el comprador pidió envío digital
  };
  items: IncomingOrderItem[];
  totalAmount: number;
};

export type StockSyncPayload = {
  tenantId: string;
  branchId: string;
  itemId: string;
  variantId?: string | null;
  sku?: string | null;
  availableQuantity: number;
  updatedAt: string;
};

/**
 * Construye el payload de stock disponible para reportar a la tienda online.
 */
export function buildStockSyncPayload(params: {
  tenantId: string;
  branchId: string;
  itemId: string;
  variantId?: string | null;
  sku?: string | null;
  balance: StockBalance;
}): StockSyncPayload {
  return {
    tenantId: params.tenantId,
    branchId: params.branchId,
    itemId: params.itemId,
    variantId: params.variantId ?? null,
    sku: params.sku ?? null,
    availableQuantity: getAvailableStock(params.balance),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Verifica firma HMAC-SHA256 en entornos Web/Edge (compatible con navegador y servidores modernos).
 * Pasa el rawBody exacto y la firma en hexadecimal recibida en la cabecera del webhook.
 */
export async function verifyWebhookSignatureHex(
  rawBody: string,
  secret: string,
  receivedSignatureHex: string
): Promise<boolean> {
  if (!rawBody || !secret || !receivedSignatureHex) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody));
  const computedHex = Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const normalizedReceived = receivedSignatureHex.trim().toLowerCase().replace(/^sha256=/, "");
  if (computedHex.length !== normalizedReceived.length) return false;

  // Comparación de tiempo constante para reducir riesgo de ataques de temporización
  let diff = 0;
  for (let i = 0; i < computedHex.length; i++) {
    diff |= computedHex.charCodeAt(i) ^ normalizedReceived.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Normaliza un pedido entrante desde tienda online para convertirlo en remisión/orden interna
 * o documento de venta según la configuración del comercio.
 */
export function normalizeEcommerceOrder(
  order: IncomingEcommerceOrder,
  autoCreateSaleDoc: boolean
): {
  ok: boolean;
  error?: string;
  normalized?: {
    tenantId: string;
    branchId: string;
    channel: "ecommerce";
    docKind: "remission" | "internal_ticket";
    externalReference: string;
    platform: string;
    customerName: string;
    customerDocType: string | null;
    customerDocNumber: string | null;
    customerEmail: string | null;
    items: IncomingOrderItem[];
    totalAmount: number;
  };
} {
  if (!order.tenantId || !order.branchId || !order.externalOrderId) {
    return { ok: false, error: "Faltan identificadores obligatorios del pedido o comercio." };
  }
  if (!Array.isArray(order.items) || order.items.length === 0) {
    return { ok: false, error: "El pedido no contiene ítems." };
  }
  for (const line of order.items) {
    if (!line.description || line.quantity <= 0) {
      return { ok: false, error: "Cada ítem debe tener descripción y cantidad mayor a cero." };
    }
  }

  return {
    ok: true,
    normalized: {
      tenantId: order.tenantId,
      branchId: order.branchId,
      channel: "ecommerce",
      docKind: autoCreateSaleDoc ? "internal_ticket" : "remission",
      externalReference: order.externalOrderId.trim(),
      platform: order.platform,
      customerName: order.customer?.fullName?.trim() || "Cliente tienda online",
      customerDocType: order.customer?.docType?.trim() || null,
      customerDocNumber: order.customer?.docNumber?.trim() || null,
      customerEmail: order.customer?.email?.trim() || null,
      items: order.items,
      totalAmount: Math.max(0, order.totalAmount),
    },
  };
}