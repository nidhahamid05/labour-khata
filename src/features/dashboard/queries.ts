import "server-only"
import { requireBusiness } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
import type { Json } from "@/types/database"
import { addDays, localToday, summarizeAttendance } from "./summary"

export type ActivityItem = { id: string; kind: "worker" | "attendance" | "payment" | "business" | "other"; title: string; created_at: string }

export async function getDashboardData() {
  await requireBusiness()
  const supabase = await createClient()
  const today = localToday()

  // RLS scopes every query to the signed-in owner's business.
  const [workers, attendance, activity] = await Promise.all([
    supabase.from("workers").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("attendance").select("attendance_date, status, total_amount").gte("attendance_date", addDays(today, -6)).lte("attendance_date", today),
    supabase.from("audit_logs").select("id, table_name, action, new_data, created_at").order("created_at", { ascending: false }).limit(5),
  ])
  if (workers.error || attendance.error || activity.error) throw new Error("Could not load dashboard")

  return {
    today,
    activeWorkers: workers.count ?? 0,
    ...summarizeAttendance(attendance.data, today),
    activity: activity.data.map(describeActivity),
  }
}

function describeActivity(a: { id: string; table_name: string; action: string; new_data: Json; created_at: string }): ActivityItem {
  const row = (a.new_data ?? {}) as Record<string, Json>
  const verb = a.action === "INSERT" ? "Added" : a.action === "UPDATE" ? "Updated" : "Removed"
  switch (a.table_name) {
    case "workers": return { id: a.id, kind: "worker", title: `${verb} worker ${row.full_name ?? ""}`.trim(), created_at: a.created_at }
    case "attendance": return { id: a.id, kind: "attendance", title: `Attendance ${a.action === "INSERT" ? "marked" : "updated"} for ${row.attendance_date ?? ""}`.trim(), created_at: a.created_at }
    case "payments": return { id: a.id, kind: "payment", title: `${row.cancelled_at ? "Cancelled" : "Recorded"} payment`, created_at: a.created_at }
    case "businesses": return { id: a.id, kind: "business", title: a.action === "INSERT" ? "Business created" : "Business details updated", created_at: a.created_at }
    default: return { id: a.id, kind: "other", title: `${verb} ${a.table_name.replace(/_/g, " ")}`, created_at: a.created_at }
  }
}
