import { type NextRequest } from 'next/server'
import { updateSession as updateSupabaseSession } from '@/lib/supabase/middleware'
import { updateSessionMiddleware as updateCustomSession } from '@/lib/auth/session'

export async function middleware(request: NextRequest) {
  // 1. Maintain Supabase cookies
  const supabaseRes = await updateSupabaseSession(request)
  
  // 2. Maintain custom JWT session
  const customRes = await updateCustomSession(request)
  
  return customRes || supabaseRes
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
