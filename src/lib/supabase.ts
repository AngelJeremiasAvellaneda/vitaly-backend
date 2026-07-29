import { createClient, SupabaseClient } from "@supabase/supabase-js";

let supabaseClient: SupabaseClient | null = null;
let serviceRoleClient: SupabaseClient | null = null;

/**
 * Inicializa el cliente Anon (respeta RLS)
 * Llamar en index.ts al startup
 */
export function initSupabase() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.warn(
      "⚠️  SUPABASE_URL o SUPABASE_ANON_KEY no configuradas. Usando fallback JSON."
    );
    return null;
  }

  supabaseClient = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { "x-vitaly-backend": "1" } },
  });

  console.log("✅ Supabase client inicializado");
  return supabaseClient;
}

/**
 * Obtiene el cliente Anon (respeta RLS)
 */
export function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase no configurado");
    }

    supabaseClient = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { "x-vitaly-backend": "1" } },
    });
  }

  return supabaseClient;
}

/**
 * Inicializa el cliente Service Role (backend privilege, bypass RLS)
 * NUNCA exponer a frontend
 */
export function initServiceRoleClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.warn(
      "⚠️  SUPABASE_SERVICE_ROLE_KEY no configurada. Alerts deshabilitadas."
    );
    return null;
  }

  serviceRoleClient = createClient(supabaseUrl, serviceRoleKey, {
    global: { headers: { "x-vitaly-backend-admin": "1" } },
  });

  console.log("✅ Service role client inicializado");
  return serviceRoleClient;
}

/**
 * Obtiene el cliente Service Role (backend admin)
 */
export function getServiceRoleClient(): SupabaseClient | null {
  return serviceRoleClient;
}

// No exportamos supabase directo para evitar crash al importar sin env vars
// Usa getSupabase() o getServiceRoleClient() en su lugar
