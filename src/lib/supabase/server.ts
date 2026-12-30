import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

// Only the publishable key is used: every query runs as the signed-in user, so RLS applies.
export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // Called from a Server Component: proxy.ts refreshes the session instead.
          }
        },
      },
    }
  )
}
