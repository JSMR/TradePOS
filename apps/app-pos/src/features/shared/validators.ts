export function sanitizeSingleLineText(input: string | null | undefined): string {
  if (!input) return "";
  // Elimina caracteres de control y colapsa espacios repetidos
  return input.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
}

export function isValidOptionalEmail(email: string | null | undefined): boolean {
  const cleaned = sanitizeSingleLineText(email);
  if (!cleaned) return true; // Es opcional salvo que se requiera envío electrónico
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned);
}

export function parsePositiveNumber(value: string | number): number | null {
  const num = typeof value === "number" ? value : Number(String(value).replace(",", ".").trim());
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

export function parseNonNegativeNumber(value: string | number): number | null {
  const num = typeof value === "number" ? value : Number(String(value).replace(",", ".").trim());
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}