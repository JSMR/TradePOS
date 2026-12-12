export type DianConfigState = {
  dianStatus: "disabled" | "pending" | "active";
  hasActiveNumbering: boolean;
  providerConfigured: boolean;
};

export type EmissionMode = "internal_ticket" | "internal_remission" | "electronic_dian";

export type EmissionRequest = {
  mode: EmissionMode;
  tenantId: string;
  branchId?: string | null;
  cashRegisterId?: string | null;
  grandTotal: number;
  dianConfig: DianConfigState;
};

export type EmissionResult =
  | {
      ok: true;
      docKind: "internal_ticket" | "remission" | "electronic_pos" | "electronic_inv";
      status: "issued" | "remission";
      requiresElectronicLog: boolean;
      message: string;
    }
  | {
      ok: false;
      reason: string;
    };

/**
 * Determina qué modos de emisión están habilitados para el comercio en su etapa actual.
 * Nunca obliga a emisión electrónica si el comercio opera con remisiones o comprobantes internos.
 */
export function resolveAvailableEmissionModes(config: DianConfigState): EmissionMode[] {
  const modes: EmissionMode[] = ["internal_ticket", "internal_remission"];

  if (
    config.dianStatus === "active" &&
    config.hasActiveNumbering &&
    config.providerConfigured
  ) {
    modes.push("electronic_dian");
  }

  return modes;
}

/**
 * Procesa una solicitud de emisión de documento interno, remisión o documento electrónico.
 */
export function processDocumentEmission(req: EmissionRequest): EmissionResult {
  if (!req.tenantId.trim()) {
    return { ok: false, reason: "Falta el identificador del comercio (tenantId)." };
  }
  if (!Number.isFinite(req.grandTotal) || req.grandTotal < 0) {
    return { ok: false, reason: "El total del documento no es válido." };
  }

  if (req.mode === "internal_remission") {
    return {
      ok: true,
      docKind: "remission",
      status: "remission",
      requiresElectronicLog: false,
      message: "Remisión interna registrada para control operativo y reserva de inventario.",
    };
  }

  if (req.mode === "internal_ticket") {
    return {
      ok: true,
      docKind: "internal_ticket",
      status: "issued",
      requiresElectronicLog: false,
      message: "Comprobante interno emitido correctamente.",
    };
  }

  // Modo electrónico (Factura Electrónica o DEE POS cuando esté habilitado y configurado)
  const available = resolveAvailableEmissionModes(req.dianConfig);
  if (!available.includes("electronic_dian")) {
    return {
      ok: false,
      reason:
        "La emisión electrónica no está activa o falta numeración/conexión configurada. Usa comprobante interno o remisión.",
    };
  }

  return {
    ok: true,
    docKind: "electronic_pos",
    status: "issued",
    requiresElectronicLog: true,
    message: "Documento electrónico listo para transmisión y registro en bitácora.",
  };
}