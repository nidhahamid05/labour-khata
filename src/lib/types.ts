import type { Tables } from "@/types/database"

export type Worker = Pick<Tables<"workers">, "id" | "full_name" | "phone" | "wage_rate" | "is_active">

export type FormState =
  | { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string[] | undefined> }
  | undefined
