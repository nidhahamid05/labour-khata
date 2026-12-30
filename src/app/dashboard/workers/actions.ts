"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { getBusiness } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import type { FormState } from "@/lib/types"
import { optionalPhone } from "@/lib/validation"

const workerSchema = z.object({
  full_name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: optionalPhone,
  wage_rate: z.coerce.number("Enter a number").min(0, "Wage cannot be negative").max(100000, "Wage is too high"),
})

const SESSION_EXPIRED = { error: "Your session has expired. Please log in again." }

// Server Actions are public endpoints: re-check the user here, never trust the page. RLS is the final guard.
export async function saveWorker(id: string | null, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = workerSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors }

  const business = await getBusiness()
  if (!business) return SESSION_EXPIRED

  const supabase = await createClient()
  const { error, count } = id
    ? await supabase.from("workers").update(parsed.data, { count: "exact" }).eq("id", id).eq("business_id", business.id)
    : await supabase.from("workers").insert({ ...parsed.data, business_id: business.id }, { count: "exact" })

  if (error) return { error: "Could not save worker. Please try again." }
  if (count === 0) return { error: "Worker not found." }
  revalidatePath("/dashboard/workers")
  return { ok: true }
}

// Workers are never deleted (their attendance and payments must stay intact); they are deactivated.
export async function setWorkerActive(id: string, isActive: boolean): Promise<FormState> {
  const business = await getBusiness()
  if (!business) return SESSION_EXPIRED

  const supabase = await createClient()
  const { error, count } = await supabase.from("workers").update({ is_active: isActive }, { count: "exact" })
    .eq("id", id).eq("business_id", business.id)
  if (error) return { error: "Could not update worker. Please try again." }
  if (count === 0) return { error: "Worker not found." }
  revalidatePath("/dashboard/workers")
  return { ok: true }
}
