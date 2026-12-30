import type { EmailOtpType } from "@supabase/supabase-js"
import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Email links (sign-up confirmation, password reset) land here.
// Handles the default PKCE `code` links and `token_hash` links from customised email templates.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const next = params.get("next") ?? "/dashboard"
  // Only same-site relative paths, so the link can't be used as an open redirect.
  const safeNext = /^\/(?![/\\])/.test(next) ? next : "/dashboard"
  const code = params.get("code")
  const tokenHash = params.get("token_hash")
  const type = params.get("type") as EmailOtpType | null

  const supabase = await createClient()
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      : { error: new Error("Missing code") }

  return NextResponse.redirect(new URL(error ? "/login?error=link" : safeNext, request.url))
}
