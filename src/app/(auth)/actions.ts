"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import type { FormState } from "@/lib/types"
import { password } from "@/lib/validation"

const credentials = z.object({
  email: z.email("Enter a valid email").trim(),
  password,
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
    options: { emailRedirectTo: `${origin}/auth/confirm?next=/onboarding` },
  })
  if (error) return { error: error.message }
  // No session means email confirmation is on in Supabase Auth settings.
  if (!data.session) return { message: "Check your email to confirm your account, then log in." }
  redirect("/onboarding")
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.object({ email: z.email("Enter a valid email").trim() }).safeParse({ email: formData.get("email") })
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await createClient()
  const origin = (await headers()).get("origin")
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  })
  // Same answer whether or not the account exists, so emails can't be probed. Rate limits are the exception.
  if (error?.status === 429) return { error: "Too many requests. Please wait a few minutes and try again." }
  return { message: "If an account exists for that email, a reset link is on its way." }
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ password, confirm: z.string() })
    .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] })
    .safeParse({ password: formData.get("password"), confirm: formData.get("confirm") })
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { error: error.message }
  redirect("/dashboard")
}
