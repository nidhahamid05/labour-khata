export type Worker = {
  id: string
  owner_id: string
  name: string
  phone: string | null
  daily_wage: number
  created_at: string
}

export type FormState =
  | { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string[] | undefined> }
  | undefined
