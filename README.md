# TradePOS

Plataforma modular multi-comercio para ventas presenciales (POS), remisiones operativas, control de inventario/kardex, integración con tiendas online y preparación opcional para emisión electrónica en Colombia (Factura Electrónica / DEE POS) cuando el comercio cuente con numeración y conexión configurada.

## Estructura principal del repositorio

- `supabase/migrations/001_init.sql`: Esquema multi-comercio (`tenants`, `branches`, `cash_registers`, `roles`, `tenant_members`, `items`, `item_variants`, `inventory_balances`, `inventory_movements`, `customers`, `documents`, `document_items`, `document_payments`, `electronic_billing_logs`, `api_integrations`, `audit_logs`) y activación de RLS.
- `supabase/migrations/002_rls_policies.sql`: Índices únicos recomendados, función `is_tenant_member` y políticas de aislamiento por comercio (`tenant_id`).
- `apps/app-pos`: Aplicación de operación (POS, remisiones/pedidos, inventario/mermas, caja/cierre de turno, roles/permisos editables, configuración y privacidad).
- `apps/web-publica`: Sitio público informativo con políticas legales, transparencia de planes y consentimiento de cookies.
- `.github/workflows`: Validaciones del repositorio y publicación estática en GitHub Pages.

## Orden de ejecución en Supabase (cuando conectes la BD)

1. Ejecuta `supabase/migrations/001_init.sql` en el SQL Editor de Supabase.
2. Ejecuta `supabase/migrations/002_rls_policies.sql` en el mismo proyecto.
3. Configura `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en tu entorno local (nunca subas `.env` o `.env.local` al repositorio).

## Privacidad, transparencia y accesibilidad

- Datos mínimos, consentimientos explícitos sin casillas premarcadas y opciones claras de exportación, eliminación y baja.
- Sin patrones oscuros, sin cobros ocultos y con enfoque en navegación por teclado, contraste adecuado y textos alternativos en imágenes.