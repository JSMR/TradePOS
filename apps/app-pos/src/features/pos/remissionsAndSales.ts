import { StockBalance, canFulfillQuantity } from "../inventory/stock";

export type TaxCategory = "IVA" | "INC" | "EXEMPT" | "EXCLUDED";

export type CartLineInput = {
  itemId: string;
  variantId?: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
  unitCostSnapshot: number;
  taxCategory: TaxCategory;
  taxRate: number; // Ej: 19 para 19%, 0 para exento/excluido
  discountAmount?: number;
  trackStock: boolean;
};

export type CalculatedLine = CartLineInput & {
  discountAmount: number;
  lineSubtotal: number;
  lineTax: number;
  lineTotal: number;
};

export type DocumentTotals = {
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
};

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateLine(line: CartLineInput, canApplyDiscount: boolean): CalculatedLine {
  const safeQty = Math.max(0, line.quantity);
  const safePrice = Math.max(0, line.unitPrice);
  const rawSubtotal = round2(safeQty * safePrice);

  const requestedDiscount = canApplyDiscount ? Math.max(0, line.discountAmount ?? 0) : 0;
  const discountAmount = Math.min(rawSubtotal, round2(requestedDiscount));
  const lineSubtotal = round2(rawSubtotal - discountAmount);

  const effectiveRate =
    line.taxCategory === "EXEMPT" || line.taxCategory === "EXCLUDED"
      ? 0
      : Math.max(0, line.taxRate);

  const lineTax = round2((lineSubtotal * effectiveRate) / 100);
  const lineTotal = round2(lineSubtotal + lineTax);

  return {
    ...line,
    discountAmount,
    lineSubtotal,
    lineTax,
    lineTotal,
  };
}

export function calculateDocumentTotals(lines: CalculatedLine[]): DocumentTotals {
  let subtotal = 0;
  let discountTotal = 0;
  let taxTotal = 0;
  let grandTotal = 0;

  for (const l of lines) {
    subtotal = round2(subtotal + l.lineSubtotal);
    discountTotal = round2(discountTotal + l.discountAmount);
    taxTotal = round2(taxTotal + l.lineTax);
    grandTotal = round2(grandTotal + l.lineTotal);
  }

  return { subtotal, discountTotal, taxTotal, grandTotal };
}

export type StockTransitionResult =
  | { ok: true; nextBalance: StockBalance; movementType: "remission_reserve" | "sale_out" }
  | { ok: false; reason: string };

/**
 * Crea una remisión: reserva stock disponible sin descontar aún la existencia física.
 */
export function applyRemissionReservation(
  current: StockBalance,
  qty: number,
  trackStock: boolean
): StockTransitionResult {
  if (!trackStock) {
    return { ok: true, nextBalance: { ...current }, movementType: "remission_reserve" };
  }
  if (!canFulfillQuantity(current, qty)) {
    return { ok: false, reason: "Stock disponible insuficiente para reservar en remisión." };
  }
  return {
    ok: true,
    movementType: "remission_reserve",
    nextBalance: {
      quantityOnHand: current.quantityOnHand,
      quantityReserved: round2(current.quantityReserved + qty),
    },
  };
}

/**
 * Convierte una remisión en venta/documento emitido:
 * libera la reserva y descuenta la existencia física.
 */
export function convertRemissionToSaleStock(
  current: StockBalance,
  reservedForThisDoc: number,
  trackStock: boolean
): StockTransitionResult {
  if (!trackStock) {
    return { ok: true, nextBalance: { ...current }, movementType: "sale_out" };
  }
  const releasedReserved = Math.max(0, round2(current.quantityReserved - reservedForThisDoc));
  const nextOnHand = round2(current.quantityOnHand - reservedForThisDoc);

  if (nextOnHand < 0) {
    return { ok: false, reason: "La existencia física no alcanza para completar la venta." };
  }

  return {
    ok: true,
    movementType: "sale_out",
    nextBalance: {
      quantityOnHand: nextOnHand,
      quantityReserved: releasedReserved,
    },
  };
}