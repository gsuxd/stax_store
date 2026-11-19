import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/types/database.types'

export function createClient() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const chain = new Proxy(
      {
        then(resolve: (value: { data: null; error: null }) => unknown) {
          return Promise.resolve({ data: null, error: null }).then(resolve)
        },
        async maybeSingle() {
          return { data: null, error: null }
        },
        async single() {
          return { data: null, error: null }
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

    return {
      from: () => chain,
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
        async signUp() {
          return { data: { user: null, session: null }, error: null }
        },
        async signInWithPassword() {
          return { data: { user: null, session: null }, error: { message: 'Demo mode' } }
        },
        async updateUser() {
          return { data: { user: null }, error: null }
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
    } as never
  }

  // createBrowserClient usa automáticamente las variables NEXT_PUBLIC_
  // y crea un singleton en el navegador para no instanciar múltiples veces.
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}