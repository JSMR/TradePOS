import { getSupabaseClient } from "./supabaseClient";
import type { StockBalance } from "../features/inventory/stock";

export type LiveInventoryRow = {
  balanceId: string;
  tenantId: string;
  branchId: string;
  branchName: string;
  itemId: string;
  sku: string;
  name: string;
  itemType: "goods" | "service" | "combo";
  minStock: number;
  unitCost: number;
  trackLotExpiry: boolean;
  balance: StockBalance;
};

export async function fetchTenantInventory(
  tenantId: string
): Promise<{ rows: LiveInventoryRow[]; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { rows: [], error: "Supabase no configurado" };

  const { data, error } = await supabase
    .from("inventory_balances")
    .select(
      `
      id,
      tenant_id,
      branch_id,
      item_id,
      quantity_on_hand,
      quantity_reserved,
      branches ( name ),
      items ( sku, name, item_type, min_stock, cost_price, track_lot_expiry )
    `
    )
    .eq("tenant_id", tenantId);

  if (error) return { rows: [], error: error.message };

  const rows: LiveInventoryRow[] = (data ?? []).map((row: any) => {
    const branch = Array.isArray(row.branches) ? row.branches[0] : row.branches;
    const item = Array.isArray(row.items) ? row.items[0] : row.items;
    return {
      balanceId: row.id,
      tenantId: row.tenant_id,
      branchId: row.branch_id,
      branchName: branch?.name ?? "Sede",
      itemId: row.item_id,
      sku: item?.sku ?? "",
      name: item?.name ?? "Ítem",
      itemType: item?.item_type ?? "goods",
      minStock: Number(item?.min_stock ?? 0),
      unitCost: Number(item?.cost_price ?? 0),
      trackLotExpiry: Boolean(item?.track_lot_expiry),
      balance: {
        quantityOnHand: Number(row.quantity_on_hand ?? 0),
        quantityReserved: Number(row.quantity_reserved ?? 0),
      },
    };
  });

  return { rows, error: null };
}

export async function registerInventoryMovement(params: {
  tenantId: string;
  branchId: string;
  balanceId: string;
  itemId: string;
  movementType: "purchase_in" | "transfer_out" | "waste_loss";
  quantity: number;
  unitCost: number;
  currentOnHand: number;
  lotCode?: string;
  expiresOn?: string;
  notes?: string;
  userId?: string;
}): Promise<{ error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase no configurado" };

  const delta = params.movementType === "purchase_in" ? params.quantity : -params.quantity;
  const nextOnHand = Math.max(0, Number((params.currentOnHand + delta).toFixed(3)));

  const { error: movError } = await supabase.from("inventory_movements").insert({
    tenant_id: params.tenantId,
    branch_id: params.branchId,
    item_id: params.itemId,
    movement_type: params.movementType,
    quantity: params.quantity,
    unit_cost: params.unitCost,
    lot_code: params.lotCode || null,
    expires_on: params.expiresOn || null,
    notes: params.notes || null,
    created_by: params.userId || null,
  });

  if (movError) return { error: movError.message };

  const { error: balError } = await supabase
    .from("inventory_balances")
    .update({
      quantity_on_hand: nextOnHand,
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.balanceId)
    .eq("tenant_id", params.tenantId);

  if (balError) return { error: balError.message };

  return { error: null };
}