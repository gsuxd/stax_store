import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {

          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          
          supabaseResponse = NextResponse.next({
            request,
          })
          
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // ==========================================
  // BARRERA DE SEGURIDAD (ROUTING PERIMETRAL)
  // ==========================================
  
  const isTryingToAccessAdmin = request.nextUrl.pathname.startsWith('/admin')

  if (isTryingToAccessAdmin && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/' // Aquí después podrías cambiarlo a '/login'
    return NextResponse.redirect(url)
  }

  // 💡 Nota Senior: El middleware solo verifica si "está logueado". 
  // La verificación de si "es superadmin o admin" (tabla admin_profile) 
  // la haremos dentro del layout.tsx del panel para no sobrecargar el Edge.

  return supabaseResponse
}