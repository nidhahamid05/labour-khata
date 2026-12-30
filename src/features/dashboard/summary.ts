// Pure helpers for the dashboard. Dates are ISO "YYYY-MM-DD" strings in the business's local day.

export type AttendanceRow = { attendance_date: string; status: string; total_amount: number | null }

// shortcut: India only (INR-first app); read a timezone from the business when other regions are supported.
const TIME_ZONE = "Asia/Kolkata"

export function localToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now) // en-CA formats as YYYY-MM-DD
}

export function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function formatLongDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
}

/** Today's headcount and the last 7 days of earnings (oldest first), summed in whole paise to avoid float drift. */
export function summarizeAttendance(rows: AttendanceRow[], today: string) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const paiseByDay = new Map(days.map((d) => [d, 0]))
  let presentToday = 0
  let absentToday = 0
  for (const r of rows) {
    if (paiseByDay.has(r.attendance_date)) paiseByDay.set(r.attendance_date, paiseByDay.get(r.attendance_date)! + Math.round((r.total_amount ?? 0) * 100))
    if (r.attendance_date !== today) continue
    if (r.status === "absent") absentToday++
    else presentToday++
  }
  const last7Days = days.map((d) => ({
    day: new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }),
    amount: paiseByDay.get(d)! / 100,
  }))
  return { presentToday, absentToday, last7Days, last7DaysTotal: [...paiseByDay.values()].reduce((a, b) => a + b, 0) / 100 }
}
