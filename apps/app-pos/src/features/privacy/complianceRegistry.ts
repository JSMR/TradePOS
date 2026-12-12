export type ImageAssetRecord = {
  path: string;
  altText: string;
  licenseType: "original_author" | "cc0_public_domain" | "licensed_commercial" | "unverified";
  sourceNote: string;
};

export type ThirdPartySdkAudit = {
  sdkName: string;
  purpose: string;
  requiresCookieConsent: boolean;
  collectsPersonalData: boolean;
  auditedOn: string;
  approved: boolean;
};

export function isImageAssetCompliant(asset: ImageAssetRecord): boolean {
  return (
    asset.licenseType !== "unverified" &&
    asset.altText.trim().length > 0 &&
    asset.sourceNote.trim().length > 0
  );
}

export function canLoadSdk(
  sdk: ThirdPartySdkAudit,
  userGrantedOptionalCookies: boolean
): boolean {
  if (!sdk.approved) return false;
  if (sdk.requiresCookieConsent && !userGrantedOptionalCookies) return false;
  return true;
}

export const INITIAL_SDK_AUDIT: ThirdPartySdkAudit[] = [
  {
    sdkName: "Supabase Client",
    purpose: "Autenticación y acceso a datos aislados por comercio (RLS)",
    requiresCookieConsent: false, // Necesario para sesión/seguridad del servicio solicitado
    collectsPersonalData: true,
    auditedOn: "2026-12-12",
    approved: true,
  },
];