-- ÍNDICES ÚNICOS RECOMENDADOS
create unique index if not exists idx_inv_balance_unique
  on inventory_balances (
    tenant_id,
    branch_id,
    item_id,
    coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
  );

create unique index if not exists idx_doc_number_unique
  on documents (tenant_id, doc_kind, coalesce(prefix, ''), number_seq)
  where number_seq is not null;

-- FUNCIÓN AUXILIAR: verifica si el usuario autenticado pertenece al comercio
create or replace function is_tenant_member(target_tenant uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from tenant_members
    where tenant_id = target_tenant
      and user_id = auth.uid()
      and is_active = true
  );
$$;

-- POLÍTICAS RLS (cada comercio solo ve y modifica sus propios datos)
create policy "tenant_access_tenants" on tenants
  for all using (is_tenant_member(id)) with check (is_tenant_member(id));

create policy "tenant_access_branches" on branches
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_cash_registers" on cash_registers
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_roles" on roles
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_members" on tenant_members
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_items" on items
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_item_variants" on item_variants
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_inventory_balances" on inventory_balances
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_inventory_movements" on inventory_movements
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_customers" on customers
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_documents" on documents
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_document_items" on document_items
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_document_payments" on document_payments
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_electronic_billing_logs" on electronic_billing_logs
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_api_integrations" on api_integrations
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));

create policy "tenant_access_audit_logs" on audit_logs
  for all using (is_tenant_member(tenant_id)) with check (is_tenant_member(tenant_id));