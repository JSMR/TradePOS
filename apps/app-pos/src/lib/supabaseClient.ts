export type SupabaseRuntimeConfig = {
  url: string | null;
  anonKey: string | null;
  isConfigured: boolean;
};

/**
 * Lee las variables públicas de Supabase de forma segura.
 * Permite desarrollar y probar la UI sin base de datos conectada hasta que decidas activarla.
 */
export function getSupabaseRuntimeConfig(): SupabaseRuntimeConfig {
  const url =
    typeof process !== "undefined" && process.env?.NEXT_PUBLIC_SUPABASE_URL
      ? process.env.NEXT_PUBLIC_SUPABASE_URL.trim()
      : null;

  const anonKey =
    typeof process !== "undefined" && process.env?.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.trim()
      : null;

  return {
    url: url || null,
    anonKey: anonKey || null,
    isConfigured: Boolean(url && anonKey),
  };
}