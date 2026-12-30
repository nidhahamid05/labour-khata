"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import type { FormState } from "@/lib/types"

const credentials = z.object({
  email: z.email("Enter a valid email").trim(),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
})

function parse(formData: FormData) {
  return credentials.safeParse({ email: formData.get("email"), password: formData.get("password") })
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parse(formData)
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { error: error.message }
  redirect("/dashboard")
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = parse(formData)
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await createClient()
  const origin = (await headers()).get("origin")
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  })
  if (error) return { error: error.message }
  // No session means email confirmation is on in Supabase Auth settings.
  if (!data.session) return { message: "Check your email to confirm your account, then log in." }
  redirect("/dashboard")
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}
