"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import type { FormState } from "@/lib/types"

const workerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{7,15}$/, "Enter a valid phone number")
    .or(z.literal(""))
    .transform((v) => v || null),
  daily_wage: z.coerce.number("Enter a number").min(0, "Wage cannot be negative").max(100000, "Wage is too high"),
})

// Server Actions are public endpoints: always re-check the user here, never trust the page.
async function requireUser() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return { supabase, userId: data?.claims?.sub as string | undefined }
}

export async function saveWorker(id: string | null, _: FormState, formData: FormData): Promise<FormState> {
  const parsed = workerSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors }

  const { supabase, userId } = await requireUser()
  if (!userId) return { error: "Your session has expired. Please log in again." }

  const { error, count } = id
    ? await supabase.from("workers").update(parsed.data, { count: "exact" }).eq("id", id).eq("owner_id", userId)
    : await supabase.from("workers").insert({ ...parsed.data, owner_id: userId }, { count: "exact" })

  if (error) return { error: "Could not save worker. Please try again." }
  if (count === 0) return { error: "Worker not found." }
  revalidatePath("/dashboard/workers")
  return { ok: true }
}

export async function deleteWorker(id: string): Promise<FormState> {
  const { supabase, userId } = await requireUser()
  if (!userId) return { error: "Your session has expired. Please log in again." }

  const { error, count } = await supabase.from("workers").delete({ count: "exact" }).eq("id", id).eq("owner_id", userId)
  if (error?.code === "23503") return { error: "This worker has attendance or payment records and cannot be deleted." }
  if (error) return { error: "Could not delete worker. Please try again." }
  if (count === 0) return { error: "Worker not found." }
  revalidatePath("/dashboard/workers")
  return { ok: true }
}
