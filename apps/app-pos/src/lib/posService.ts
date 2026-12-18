import { getSupabaseClient } from "./supabaseClient";
import type { TaxCategory } from "../features/pos/remissionsAndSales";
import type { StockBalance } from "../features/inventory/stock";

export type LivePosProduct = {
  id: string; // item_id
  balanceId: string;
  tenantId: string;
  branchId: string;
  sku: string;
  barcode: string;
  name: string;
  unitPrice: number;
  unitCost: number;
  taxCategory: TaxCategory;
  taxRate: number;
  trackStock: boolean;
  balance: StockBalance;
};

export type PosCartLineInput = {
  product: LivePosProduct;
  quantity: number;
  discountAmount?: number;
};

export async function fetchPosCatalog(
  tenantId: string,
  branchId?: string | null
): Promise<{ items: LivePosProduct[]; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { items: [], error: "Supabase no configurado" };

  let query = supabase
    .from("inventory_balances")
    .select(
      `
      id,
      tenant_id,
      branch_id,
      item_id,
      quantity_on_hand,
      quantity_reserved,
      items (
        sku,
        barcode,
        name,
        item_type,
        sale_price,
        cost_price,
        tax_category,
        tax_rate,
        track_stock,
        is_active
      )
    `
    )
    .eq("tenant_id", tenantId);

  if (branchId) {
    query = query.eq("branch_id", branchId);
  }

  const { data, error } = await query;
  if (error) return { items: [], error: error.message };

  const items: LivePosProduct[] = (data ?? [])
    .map((row: any) => {
      const item = Array.isArray(row.items) ? row.items[0] : row.items;
      if (!item || item.is_active === false) return null;

      const rawTaxCategory = String(item.tax_category ?? "EXEMPT").toUpperCase();
      const taxCategory: TaxCategory =
        rawTaxCategory === "IVA" ||
        rawTaxCategory === "INC" ||
        rawTaxCategory === "EXCLUDED"
          ? rawTaxCategory
          : "EXEMPT";

      return {
        id: row.item_id,
        balanceId: row.id,
        tenantId: row.tenant_id,
        branchId: row.branch_id,
        sku: item.sku ?? "",
        barcode: item.barcode ?? "",
        name: item.name ?? "Ítem",
        unitPrice: Number(item.sale_price ?? 0),
        unitCost: Number(item.cost_price ?? 0),
        taxCategory,
        taxRate: Number(item.tax_rate ?? 0),
        trackStock: Boolean(item.track_stock),
        balance: {
          quantityOnHand: Number(row.quantity_on_hand ?? 0),
          quantityReserved: Number(row.quantity_reserved ?? 0),
        },
      };
    })
    .filter((x): x is LivePosProduct => x !== null);

  return { items, error: null };
}

export async function createPosDocument(params: {
  tenantId: string;
  branchId: string;
  cashRegisterId?: string | null;
  customerId?: string | null;
  userId?: string | null;
  docKind: "remission" | "internal_ticket";
  paymentMethod: "cash" | "transfer" | "card" | "digital_wallet" | "credit" | "other";
  lines: PosCartLineInput[];
}): Promise<{ docId?: string; docLabel?: string; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase no configurado" };

  if (params.lines.length === 0) {
    return { error: "No hay líneas para registrar." };
  }

  let subtotal = 0;
  let taxTotal = 0;
  let discountTotal = 0;
  let grandTotal = 0;

  const preparedLines = params.lines.map(({ product, quantity, discountAmount = 0 }) => {
    const gross = product.unitPrice * quantity;
    const lineDiscount = Math.min(gross, Math.max(0, discountAmount));
    const lineSubtotal = Math.max(0, gross - lineDiscount);
    const effectiveRate =
      product.taxCategory === "EXEMPT" || product.taxCategory === "EXCLUDED"
        ? 0
        : product.taxRate / 100;
    const lineTax = Math.round(lineSubtotal * effectiveRate);
    const lineTotal = lineSubtotal + lineTax;

    subtotal += lineSubtotal;
    discountTotal += lineDiscount;
    taxTotal += lineTax;
    grandTotal += lineTotal;

    return {
      product,
      quantity,
      lineSubtotal,
      lineTax,
      lineTotal,
    };
  });

  const prefix = params.docKind === "remission" ? "REM" : "POS";
  const numberSeq = Number(Date.now().toString().slice(-8));

  const { data: docData, error: docError } = await supabase
    .from("documents")
    .insert({
      tenant_id: params.tenantId,
      branch_id: params.branchId,
      cash_register_id: params.cashRegisterId || null,
      customer_id: params.customerId || null,
      channel: "pos",
      doc_kind: params.docKind,
      status: params.docKind === "remission" ? "remission" : "issued",
      prefix,
      number_seq: numberSeq,
      subtotal,
      tax_total: taxTotal,
      discount_total: discountTotal,
      grand_total: grandTotal,
      created_by: params.userId || null,
    })
    .select("id")
    .single();

  if (docError || !docData) {
    return { error: docError?.message ?? "No se pudo crear el documento." };
  }

  const docId = docData.id as string;

  const itemRows = preparedLines.map((l) => ({
    tenant_id: params.tenantId,
    document_id: docId,
    item_id: l.product.id,
    variant_id: null,
    description: l.product.name,
    quantity: l.quantity,
    unit_price: l.product.unitPrice,
    unit_cost_snapshot: l.product.unitCost,
    tax_rate: l.product.taxRate,
    line_total: l.lineTotal,
  }));

  const { error: itemsError } = await supabase.from("document_items").insert(itemRows);
  if (itemsError) return { error: itemsError.message };

  if (params.docKind === "internal_ticket") {
    const { error: payError } = await supabase.from("document_payments").insert({
      tenant_id: params.tenantId,
      document_id: docId,
      payment_method: params.paymentMethod,
      amount: grandTotal,
    });
    if (payError) return { error: payError.message };
  }

  for (const l of preparedLines) {
    if (!l.product.trackStock) continue;

    const movementType = params.docKind === "remission" ? "remission_reserve" : "sale_out";

    const { error: movError } = await supabase.from("inventory_movements").insert({
      tenant_id: params.tenantId,
      branch_id: params.branchId,
      item_id: l.product.id,
      movement_type: movementType,
      quantity: l.quantity,
      unit_cost: l.product.unitCost,
      reference_doc_id: docId,
      created_by: params.userId || null,
    });
    if (movError) return { error: movError.message };

    const nextBalance =
      params.docKind === "remission"
        ? {
            quantity_on_hand: l.product.balance.quantityOnHand,
            quantity_reserved: Number(
              (l.product.balance.quantityReserved + l.quantity).toFixed(3)
            ),
          }
        : {
            quantity_on_hand: Math.max(
              0,
              Number((l.product.balance.quantityOnHand - l.quantity).toFixed(3))
            ),
            quantity_reserved: l.product.balance.quantityReserved,
          };

    const { error: balError } = await supabase
      .from("inventory_balances")
      .update({
        ...nextBalance,
        updated_at: new Date().toISOString(),
      })
      .eq("id", l.product.balanceId)
      .eq("tenant_id", params.tenantId);

    if (balError) return { error: balError.message };
  }

  return { docId, docLabel: `${prefix}-${numberSeq}`, error: null };
}