export type ShiftPaymentMethod =
  | "cash"
  | "transfer"
  | "card"
  | "digital_wallet"
  | "credit"
  | "other";

export type ShiftPaymentEntry = {
  method: ShiftPaymentMethod;
  amount: number;
};

export type PettyCashOutflow = {
  amount: number;
  reason: string;
};

export type ShiftSummary = {
  openingCash: number;
  totalsByMethod: Record<ShiftPaymentMethod, number>;
  pettyCashOutflowsTotal: number;
  expectedCashInDrawer: number;
  countedCash: number | null;
  cashDifference: number | null; // Positivo = sobrante, negativo = faltante, 0 = cuadrado
};

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateShiftSummary(params: {
  openingCash: number;
  payments: ShiftPaymentEntry[];
  pettyCashOutflows?: PettyCashOutflow[];
  countedCash?: number | null;
}): ShiftSummary {
  const openingCash = Math.max(0, round2(params.openingCash));

  const totalsByMethod: Record<ShiftPaymentMethod, number> = {
    cash: 0,
    transfer: 0,
    card: 0,
    digital_wallet: 0,
    credit: 0,
    other: 0,
  };

  for (const p of params.payments) {
    if (p.amount > 0 && p.method in totalsByMethod) {
      totalsByMethod[p.method] = round2(totalsByMethod[p.method] + p.amount);
    }
  }

  const pettyCashOutflowsTotal = round2(
    (params.pettyCashOutflows ?? []).reduce(
      (acc, item) => acc + Math.max(0, item.amount),
      0
    )
  );

  const expectedCashInDrawer = round2(
    openingCash + totalsByMethod.cash - pettyCashOutflowsTotal
  );

  const countedCash =
    params.countedCash === null || params.countedCash === undefined
      ? null
      : Math.max(0, round2(params.countedCash));

  const cashDifference =
    countedCash === null ? null : round2(countedCash - expectedCashInDrawer);

  return {
    openingCash,
    totalsByMethod,
    pettyCashOutflowsTotal,
    expectedCashInDrawer,
    countedCash,
    cashDifference,
  };
}