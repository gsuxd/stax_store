import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { Database } from '@/types/database.types'

// En Docker, usa la URL interna (ej. http://host.docker.internal:54321)
// para evitar resolver el dominio. Fuera de Docker, usa la URL pública.
const SUPABASE_URL =
  process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!

export function isDemoMode() {
  return (
    process.env.DEMO_MODE === 'true' ||
    (!process.env.DEMO_MODE && !SUPABASE_URL)
  )
}

function createDemoQueryChain() {
  const emptyResult = { data: null, error: null, count: 0 }

  const chain = new Proxy(
    {
      then(
        resolve: (value: typeof emptyResult) => unknown,
        reject: (reason: unknown) => unknown,
      ) {
        return Promise.resolve(emptyResult).then(resolve, reject)
      },
      async maybeSingle() {
        return emptyResult
      },
      async single() {
        return emptyResult
      },
    },
    {
      get(target, property) {
        if (property in target) {
          return Reflect.get(target, property)
        }
        return () => chain
      },
    },
  )

  return chain
}

function createDemoClient() {
  const storage = {
    from() {
      return {
        async upload() {
          return { data: null, error: null }
        },
        async remove() {
          return { data: null, error: null }
        },
        getPublicUrl(path: string) {
          return { data: { publicUrl: `/demo/${path}` } }
        },
      }
    },
  }

  return {
    from() {
      return createDemoQueryChain()
    },
    auth: {
      async getUser() {
        return { data: { user: null }, error: null }
      },
      async getSession() {
        return { data: { session: null }, error: null }
      },
      async signOut() {
        return { error: null }
      },
      onAuthStateChange() {
        return {
          data: {
            subscription: {
              unsubscribe() {},
            },
          },
        }
      },
    },
    storage,
    async rpc() {
      return emptyDemoResult()
    },
  }
}

function emptyDemoResult() {
  return { data: null, error: null }
}

export async function createClient() {
  if (isDemoMode()) {
    return createDemoClient() as never
  }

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
  if (isDemoMode()) {
    return createDemoClient() as never
  }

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