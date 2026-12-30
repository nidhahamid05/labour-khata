"use server"

import { redirect } from "next/navigation"
import { z } from "zod"
import { getUserId } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import type { FormState } from "@/lib/types"
import { optionalPhone } from "@/lib/validation"

const businessSchema = z.object({
  name: z.string().trim().min(2, "Business name must be at least 2 characters").max(120),
  phone: optionalPhone,
})

export async function createBusiness(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = businessSchema.safeParse({ name: formData.get("name"), phone: formData.get("phone") })
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors }
  if (!(await getUserId())) return { error: "Your session has expired. Please log in again." }

  const supabase = await createClient()
  // owner_id defaults to auth.uid() in the database; RLS rejects any other owner.
  const { error } = await supabase.from("businesses").insert(parsed.data)
  // 23505: this owner already has a business (double submit or second tab) — just continue.
  if (error && error.code !== "23505") return { error: "Could not create your business. Please try again." }
  redirect("/dashboard")
}
