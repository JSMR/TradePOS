export type EmissionMode = "internal_remission" | "internal_ticket" | "electronic_dian";

export type DianTenantConfig = {
  dianStatus: "disabled" | "pending" | "active";
  hasActiveNumbering: boolean;
  providerConfigured: boolean;
};

export function resolveAvailableEmissionModes(config: DianTenantConfig): EmissionMode[] {
  const modes: EmissionMode[] = ["internal_remission", "internal_ticket"];
  if (
    config.dianStatus === "active" &&
    config.hasActiveNumbering &&
    config.providerConfigured
  ) {
    modes.push("electronic_dian");
  }
  return modes;
}