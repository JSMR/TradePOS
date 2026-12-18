import { getSupabaseClient } from "./supabaseClient";
import type { ShiftPaymentEntry } from "../features/pos/cashRegisterShift";

export type PaymentMethod =
  | "cash"
  | "transfer"
  | "card"
  | "digital_wallet"
  | "credit"
  | "other";

const VALID_METHODS: PaymentMethod[] = [
  "cash",
  "transfer",
  "card",
  "digital_wallet",
  "credit",
  "other",
];

export async function fetchShiftPayments(params: {
  tenantId: string;
  branchId?: string | null;
  sinceIso?: string;
}): Promise<{ payments: ShiftPaymentEntry[]; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { payments: [], error: "Supabase no configurado" };
  }

  let query = supabase
    .from("document_payments")
    .select(
      `
      payment_method,
      amount,
      paid_at,
      documents!inner (
        tenant_id,
        branch_id,
        status
      )
    `
    )
    .eq("tenant_id", params.tenantId)
    .eq("documents.status", "issued");

  if (params.branchId) {
    query = query.eq("documents.branch_id", params.branchId);
  }

  if (params.sinceIso) {
    query = query.gte("paid_at", params.sinceIso);
  }

  const { data, error } = await query;
  if (error) {
    return { payments: [], error: error.message };
  }

  const payments: ShiftPaymentEntry[] = (data ?? []).map((row: any) => {
    const rawMethod = String(row.payment_method ?? "other") as PaymentMethod;
    const method: PaymentMethod = VALID_METHODS.includes(rawMethod) ? rawMethod : "other";
    return {
      method,
      amount: Number(row.amount ?? 0),
    };
  });

  return { payments, error: null };
}

export async function recordShiftAuditLog(params: {
  tenantId: string;
  userId?: string | null;
  action: "shift_open" | "petty_cash_outflow" | "shift_close";
  payload: Record<string, unknown>;
}): Promise<{ error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { error: "Supabase no configurado" };
  }

  const { error } = await supabase.from("audit_logs").insert({
    tenant_id: params.tenantId,
    actor_user_id: params.userId ?? null,
    action: params.action,
    entity_type: "cash_register_shift",
    metadata: params.payload,
  });

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}