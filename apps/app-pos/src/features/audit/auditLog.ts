export type AuditActionCategory =
  | "role_permissions_updated"
  | "remission_converted_to_sale"
  | "inventory_adjustment"
  | "cash_shift_closed"
  | "privacy_deletion_requested"
  | "dian_config_updated";

export type AuditLogEntry = {
  id: string;
  tenantId: string;
  actorLabel: string; // Identificador interno del miembro (sin exponer datos innecesarios)
  action: AuditActionCategory;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
};

export function createAuditEntry(params: {
  tenantId: string;
  actorLabel: string;
  action: AuditActionCategory;
  entityType: string;
  entityId: string;
  summary: string;
}): AuditLogEntry {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tenantId: params.tenantId,
    actorLabel: params.actorLabel.trim() || "system",
    action: params.action,
    entityType: params.entityType.trim(),
    entityId: params.entityId.trim(),
    summary: params.summary.trim(),
    createdAt: new Date().toISOString(),
  };
}