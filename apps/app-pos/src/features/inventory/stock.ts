export type StockBalance = {
  quantityOnHand: number;
  quantityReserved: number;
};

/**
 * Calcula el stock disponible para venta o reserva descontando lo reservado
 * (por ejemplo, en remisiones o pedidos pendientes).
 */
export function getAvailableStock(balance: StockBalance): number {
  const onHand = Number.isFinite(balance.quantityOnHand) ? balance.quantityOnHand : 0;
  const reserved = Number.isFinite(balance.quantityReserved) ? balance.quantityReserved : 0;
  const available = onHand - reserved;
  return Math.max(0, Math.round((available + Number.EPSILON) * 1000) / 1000);
}

/**
 * Verifica si hay suficiente stock disponible para cubrir una cantidad solicitada.
 */
export function canFulfillQuantity(balance: StockBalance, requestedQty: number): boolean {
  if (!Number.isFinite(requestedQty) || requestedQty <= 0) return false;
  return getAvailableStock(balance) >= requestedQty;
}