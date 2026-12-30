import "server-only"
import { cache } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

// Data Access Layer: the one place pages and actions learn who the user is and which business they own.
// getClaims() verifies the JWT; never trust getSession() on the server.
export const getUserId = cache(async () => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return data?.claims?.sub ?? null
})

// RLS returns only the caller's own business (one per owner in v1).
export const getBusiness = cache(async () => {
  if (!(await getUserId())) return null
  const supabase = await createClient()
  const { data, error } = await supabase.from("businesses").select("id, name").maybeSingle()
  if (error) throw new Error(`Could not load business (${error.code}): ${error.message}`)
  return data
})

export async function requireBusiness() {
  if (!(await getUserId())) redirect("/login")
  const business = await getBusiness()
  if (!business) redirect("/onboarding")
  return business
}
