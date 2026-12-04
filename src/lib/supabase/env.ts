// Les deux valeurs ci-dessous sont publiques par conception (protégées par les règles de sécurité de la base).
// La clé IA, elle, reste uniquement côté serveur (voir src/lib/ai).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured() {
  return SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
}
