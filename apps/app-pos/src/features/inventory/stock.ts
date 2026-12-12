export type StockBalance = {
  quantityOnHand: number;    // Existencia física total en sede
  quantityReserved: number;  // Reservado por remisiones o pedidos pendientes
};

export function getAvailableStock(balance: StockBalance): number {
  return Math.max(0, Number((balance.quantityOnHand - balance.quantityReserved).toFixed(3)));
}

export function canFulfillQuantity(balance: StockBalance, requestedQty: number): boolean {
  return requestedQty > 0 && getAvailableStock(balance) >= requestedQty;
}