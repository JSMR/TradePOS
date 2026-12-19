import { getSupabaseClient } from "./supabaseClient";

export type LiveRemissionRow = {
  id: string;
  prefix: string | null;
  numberSeq: number | null;
  channel: string;
  status: string;
  grandTotal: number;
  issuedAt: string;
  branchId: string | null;
  customerId: string | null;
};

export type LiveCustomerRow = {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  marketingConsent: boolean;
  createdAt: string;
};

export async function fetchRemissions(
  tenantId: string
): Promise<{ rows: LiveRemissionRow[]; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { rows: [], error: "Supabase no configurado" };

  const { data, error } = await supabase
    .from("documents")
    .select("id, prefix, number_seq, channel, status, grand_total, issued_at, branch_id, customer_id")
    .eq("tenant_id", tenantId)
    .eq("doc_kind", "remission")
    .order("issued_at", { ascending: false });

  if (error) return { rows: [], error: error.message };

  const rows: LiveRemissionRow[] = (data ?? []).map((r: any) => ({
    id: r.id,
    prefix: r.prefix ?? "REM",
    numberSeq: r.number_seq ?? null,
    channel: r.channel ?? "pos",
    status: r.status ?? "remission",
    grandTotal: Number(r.grand_total ?? 0),
    issuedAt: r.issued_at,
    branchId: r.branch_id ?? null,
    customerId: r.customer_id ?? null,
  }));

  return { rows, error: null };
}

/**
 * Convierte una remisión en venta emitida de forma idempotente:
 * - Si ya tiene status === 'converted', no duplica documento ni toca balances.
 * - Libera quantity_reserved y descuenta quantity_on_hand según document_items.
 */
export async function convertRemissionToSale(params: {
  tenantId: string;
  remissionId: string;
  paymentMethod: "cash" | "transfer" | "card" | "digital_wallet" | "credit" | "other";
  userId?: string | null;
}): Promise<{ saleDocId?: string; alreadyConverted?: boolean; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase no configurado" };

  const { data: rem, error: remError } = await supabase
    .from("documents")
    .select("id, branch_id, cash_register_id, customer_id, status, subtotal, tax_total, discount_total, grand_total")
    .eq("id", params.remissionId)
    .eq("tenant_id", params.tenantId)
    .single();

  if (remError || !rem) {
    return { error: remError?.message ?? "Remisión no encontrada." };
  }

  if (rem.status === "converted") {
    return { alreadyConverted: true, error: null };
  }

  const { data: items, error: itemsError } = await supabase
    .from("document_items")
    .select("item_id, variant_id, description, quantity, unit_price, unit_cost_snapshot, tax_rate, line_total")
    .eq("document_id", rem.id)
    .eq("tenant_id", params.tenantId);

  if (itemsError) return { error: itemsError.message };

  const nextSeq = Number(Date.now().toString().slice(-8));

  const { data: saleDoc, error: saleError } = await supabase
    .from("documents")
    .insert({
      tenant_id: params.tenantId,
      branch_id: rem.branch_id,
      cash_register_id: rem.cash_register_id,
      customer_id: rem.customer_id,
      channel: "pos",
      doc_kind: "internal_ticket",
      status: "issued",
      source_document_id: rem.id,
      prefix: "POS",
      number_seq: nextSeq,
      subtotal: rem.subtotal,
      tax_total: rem.tax_total,
      discount_total: rem.discount_total,
      grand_total: rem.grand_total,
      created_by: params.userId ?? null,
    })
    .select("id")
    .single();

  if (saleError || !saleDoc) {
    return { error: saleError?.message ?? "No se pudo crear la venta." };
  }

  if (items && items.length > 0) {
    const saleItems = items.map((it: any) => ({
      tenant_id: params.tenantId,
      document_id: saleDoc.id,
      item_id: it.item_id,
      variant_id: it.variant_id,
      description: it.description,
      quantity: it.quantity,
      unit_price: it.unit_price,
      unit_cost_snapshot: it.unit_cost_snapshot,
      tax_rate: it.tax_rate,
      line_total: it.line_total,
    }));

    const { error: copyErr } = await supabase.from("document_items").insert(saleItems);
    if (copyErr) return { error: copyErr.message };

    // Ajustar saldos: liberar reserva y descontar físico
    for (const it of items) {
      if (!it.item_id || !rem.branch_id) continue;
      const qty = Number(it.quantity ?? 0);

      const { data: bal } = await supabase
        .from("inventory_balances")
        .select("id, quantity_on_hand, quantity_reserved")
        .eq("tenant_id", params.tenantId)
        .eq("branch_id", rem.branch_id)
        .eq("item_id", it.item_id)
        .maybeSingle();

      if (bal) {
        const nextReserved = Math.max(0, Number((Number(bal.quantity_reserved) - qty).toFixed(3)));
        const nextOnHand = Math.max(0, Number((Number(bal.quantity_on_hand) - qty).toFixed(3)));

        await supabase
          .from("inventory_balances")
          .update({
            quantity_reserved: nextReserved,
            quantity_on_hand: nextOnHand,
            updated_at: new Date().toISOString(),
          })
          .eq("id", bal.id)
          .eq("tenant_id", params.tenantId);
      }

      await supabase.from("inventory_movements").insert({
        tenant_id: params.tenantId,
        branch_id: rem.branch_id,
        item_id: it.item_id,
        movement_type: "sale_out",
        quantity: qty,
        unit_cost: Number(it.unit_cost_snapshot ?? 0),
        reference_doc_id: saleDoc.id,
        created_by: params.userId ?? null,
      });
    }
  }

  const { error: payError } = await supabase.from("document_payments").insert({
    tenant_id: params.tenantId,
    document_id: saleDoc.id,
    payment_method: params.paymentMethod,
    amount: Number(rem.grand_total ?? 0),
  });
  if (payError) return { error: payError.message };

  const { error: updError } = await supabase
    .from("documents")
    .update({ status: "converted" })
    .eq("id", rem.id)
    .eq("tenant_id", params.tenantId);

  if (updError) return { error: updError.message };

  return { saleDocId: saleDoc.id, error: null };
}

export async function fetchCustomersMinimal(
  tenantId: string
): Promise<{ rows: LiveCustomerRow[]; error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { rows: [], error: "Supabase no configurado" };

  const { data, error } = await supabase
    .from("customers")
    .select("id, full_name, email, phone, marketing_opt_in, created_at")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false });

  if (error) return { rows: [], error: error.message };

  return {
    rows: (data ?? []).map((c: any) => ({
      id: c.id,
      fullName: c.full_name ?? null,
      email: c.email ?? null,
      phone: c.phone ?? null,
      marketingConsent: Boolean(c.marketing_opt_in),
      createdAt: c.created_at,
    })),
    error: null,
  };
}

export async function createCustomerMinimal(params: {
  tenantId: string;
  fullName: string;
  email?: string;
  phone?: string;
  marketingConsent: boolean;
}): Promise<{ error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase no configurado" };

  const { error } = await supabase.from("customers").insert({
    tenant_id: params.tenantId,
    full_name: params.fullName.trim(),
    email: params.email?.trim() || null,
    phone: params.phone?.trim() || null,
    marketing_opt_in: params.marketingConsent,
    marketing_opt_in_at: params.marketingConsent ? new Date().toISOString() : null,
  });

  return { error: error?.message ?? null };
}

export async function logPrivacyRequest(params: {
  tenantId: string;
  userId?: string | null;
  contactValue: string;
  requestType: "delete" | "export";
}): Promise<{ error: string | null }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase no configurado" };

  const { error } = await supabase.from("audit_logs").insert({
    tenant_id: params.tenantId,
    actor_user_id: params.userId ?? null,
    action: params.requestType === "delete" ? "privacy_delete_request" : "privacy_export_request",
    entity_type: "customer_privacy",
    metadata: { contact: params.contactValue.trim() },
  });

  return { error: error?.message ?? null };
}