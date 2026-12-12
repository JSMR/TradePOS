-- Extensiones recomendadas
create extension if not exists "pgcrypto";

-- 1. COMERCIOS (MULTI-TENANT)
create table tenants (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  trade_name text not null,
  tax_id text, -- NIT o identificación cuando aplique (opcional en etapa inicial)
  contact_email text not null,
  contact_phone text,
  address_summary text,
  -- Configuración modular según tipo de comercio y etapa
  modules_config jsonb not null default '{
    "variants": false,
    "lot_expiry": false,
    "tables_or_shifts": true,
    "ecommerce_api": false
  }'::jsonb,
  -- Preparación futura para facturación electrónica / DEE POS
  dian_status text not null default 'disabled' check (dian_status in ('disabled', 'pending', 'active')),
  dian_provider text,
  dian_numbering_resolution text,
  created_at timestamptz not null default now()
);

-- 2. SEDES Y CAJAS
create table branches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table cash_registers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete cascade,
  name text not null,
  is_active boolean not null default true
);

-- 3. ROLES Y PERMISOS EDITABLES POR EL ADMIN
create table roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null, -- Ej: admin, seller, warehouse, accountant
  is_system_admin boolean not null default false,
  -- Matriz de permisos modificable por el administrador
  permissions jsonb not null default '{
    "can_sell": false,
    "can_issue_remission": true,
    "can_issue_electronic_doc": false,
    "can_void_or_credit_note": false,
    "can_apply_discount": false,
    "can_view_cost": false,
    "can_manage_inventory": false,
    "can_manage_branches_and_cash": false,
    "can_manage_users_roles": false,
    "can_manage_integrations": false,
    "can_manage_privacy_requests": false
  }'::jsonb
);

create table tenant_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid not null, -- Enlaza con auth.users de Supabase o tabla de usuarios propia
  role_id uuid not null references roles(id),
  default_branch_id uuid references branches(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

-- 4. CATÁLOGO UNIVERSAL (BIENES, SERVICIOS, COMBOS)
create table items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  sku text,
  barcode text,
  name text not null,
  item_type text not null default 'goods' check (item_type in ('goods', 'service', 'combo')),
  unit_label text not null default 'UND',
  sale_price numeric(14, 2) not null default 0 check (sale_price >= 0),
  cost_price numeric(14, 2) not null default 0 check (cost_price >= 0),
  tax_category text not null default 'IVA' check (tax_category in ('IVA', 'INC', 'EXEMPT', 'EXCLUDED')),
  tax_rate numeric(5, 2) not null default 0,
  track_stock boolean not null default true,
  has_variants boolean not null default false,
  track_lot_expiry boolean not null default false,
  min_stock numeric(14, 3) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table item_variants (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  item_id uuid not null references items(id) on delete cascade,
  variant_name text not null, -- Ej: Talla M / Negro, Paquete x 12
  sku text,
  barcode text,
  sale_price numeric(14, 2),
  cost_price numeric(14, 2),
  is_active boolean not null default true
);

-- 5. INVENTARIO Y KARDEX (MOVIMIENTOS INMUTABLES)
create table inventory_balances (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete cascade,
  item_id uuid not null references items(id) on delete cascade,
  variant_id uuid references item_variants(id) on delete cascade,
  quantity_on_hand numeric(14, 3) not null default 0,
  quantity_reserved numeric(14, 3) not null default 0, -- Ej: remisiones o pedidos pendientes
  updated_at timestamptz not null default now()
);

create table inventory_movements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete cascade,
  item_id uuid not null references items(id) on delete cascade,
  variant_id uuid references item_variants(id),
  movement_type text not null check (movement_type in (
    'purchase_in',
    'sale_out',
    'remission_reserve',
    'remission_release',
    'transfer_in',
    'transfer_out',
    'waste_loss',
    'adjustment_in',
    'adjustment_out',
    'return_in'
  )),
  quantity numeric(14, 3) not null,
  unit_cost numeric(14, 2) not null default 0,
  lot_code text,
  expires_on date,
  reference_doc_id uuid,
  notes text,
  created_by uuid,
  created_at timestamptz not null default now()
);

-- 6. CLIENTES (DATOS MÍNIMOS Y CONSENTIMIENTO)
create table customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  doc_type text, -- CC, CE, NIT, etc. (nunca forzar RUT si no corresponde)
  doc_number text,
  full_name text not null,
  email text, -- Opcional; necesario solo si se solicita envío electrónico
  marketing_opt_in boolean not null default false,
  marketing_opt_in_at timestamptz,
  data_deletion_requested_at timestamptz,
  created_at timestamptz not null default now()
);

-- 7. REMISIONES, VENTAS Y DOCUMENTOS (PRESENCIAL / DIGITAL / ELECTRÓNICO)
create table documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  branch_id uuid references branches(id),
  cash_register_id uuid references cash_registers(id),
  customer_id uuid references customers(id),
  channel text not null default 'pos' check (channel in ('pos', 'ecommerce', 'api', 'internal')),
  doc_kind text not null check (doc_kind in (
    'remission',       -- Remisión / control interno
    'internal_ticket', -- Comprobante interno no electrónico
    'electronic_pos',  -- Documento Equivalente Electrónico POS (futuro/activo)
    'electronic_inv',  -- Factura Electrónica de Venta (futuro/activo)
    'credit_note',     -- Nota crédito
    'debit_note'       -- Nota débito
  )),
  status text not null default 'draft' check (status in ('draft', 'remission', 'issued', 'converted', 'credited', 'voided')),
  source_document_id uuid references documents(id), -- Ej: remisión convertida o factura referenciada
  prefix text,
  number_seq bigint,
  subtotal numeric(14, 2) not null default 0,
  tax_total numeric(14, 2) not null default 0,
  discount_total numeric(14, 2) not null default 0,
  grand_total numeric(14, 2) not null default 0,
  created_by uuid,
  issued_at timestamptz not null default now()
);

create table document_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  item_id uuid references items(id),
  variant_id uuid references item_variants(id),
  description text not null,
  quantity numeric(14, 3) not null check (quantity > 0),
  unit_price numeric(14, 2) not null,
  unit_cost_snapshot numeric(14, 2) not null default 0,
  tax_rate numeric(5, 2) not null default 0,
  line_total numeric(14, 2) not null
);

create table document_payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  payment_method text not null check (payment_method in ('cash', 'transfer', 'card', 'digital_wallet', 'credit', 'other')),
  amount numeric(14, 2) not null check (amount > 0),
  paid_at timestamptz not null default now()
);

-- 8. LOG DE EMISIÓN ELECTRÓNICA (ACTIVABLE CUANDO HAYA NUMERACIÓN Y CONEXIÓN)
create table electronic_billing_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  cufe_or_code text,
  validation_status text not null default 'pending' check (validation_status in ('pending', 'accepted', 'rejected', 'contingency')),
  provider_response jsonb,
  xml_url text,
  pdf_url text,
  created_at timestamptz not null default now()
);

-- 9. INTEGRACIÓN CON TIENDAS ONLINE (API / WEBHOOKS) Y AUDITORÍA
create table api_integrations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  platform_name text not null, -- Ej: woocommerce, shopify, custom_web
  api_key_hash text not null,
  webhook_secret_hash text not null,
  sync_stock boolean not null default true,
  auto_create_doc boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  actor_user_id uuid,
  branch_id uuid,
  action text not null, -- Ej: role_permission_updated, remission_converted, data_deletion_requested
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ACTIVAR ROW LEVEL SECURITY (RLS) EN TODAS LAS TABLAS
alter table tenants enable row level security;
alter table branches enable row level security;
alter table cash_registers enable row level security;
alter table roles enable row level security;
alter table tenant_members enable row level security;
alter table items enable row level security;
alter table item_variants enable row level security;
alter table inventory_balances enable row level security;
alter table inventory_movements enable row level security;
alter table customers enable row level security;
alter table documents enable row level security;
alter table document_items enable row level security;
alter table document_payments enable row level security;
alter table electronic_billing_logs enable row level security;
alter table api_integrations enable row level security;
alter table audit_logs enable row level security;