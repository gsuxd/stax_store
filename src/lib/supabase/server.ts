import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { Database } from '@/types/database.types'

// En Docker, usa la URL interna (ej. http://host.docker.internal:54321)
// para evitar resolver el dominio. Fuera de Docker, usa la URL pública.
const SUPABASE_URL =
  process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            
          }
        },
      },
    }
  )
}

// Service / admin client using the Supabase service role key.
// Use this from Server Actions when you need elevated permissions
// (for example to write to `global_settings`). Keep the key out of client bundles.
export function createServiceClient() {
  return createSupabaseClient<Database>(
    SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY!,
  )
}

/**
 * Convierte una URL de storage generada por getPublicUrl() a la URL pública.
 *
 * Cuando el servidor corre en Docker y usa SUPABASE_INTERNAL_URL
 * (ej. http://host.docker.internal:54321), getPublicUrl() devuelve una URL
 * interna que el navegador no puede resolver. Esta función reemplaza el prefijo
 * interno por NEXT_PUBLIC_SUPABASE_URL para que las imágenes sean accesibles
 * desde el cliente.
 */
export function toPublicStorageUrl(internalUrl: string): string {
  if (process.env.SUPABASE_INTERNAL_URL) {
    return internalUrl.replace(
      process.env.SUPABASE_INTERNAL_URL,
      process.env.NEXT_PUBLIC_SUPABASE_URL!
    )
  }
  return internalUrl
}