import { expect, test } from "vitest"
import { addDays, localToday, summarizeAttendance } from "./summary"

test("localToday uses India time", () => {
  expect(localToday(new Date("2026-12-30T20:00:00Z"))).toBe("2026-12-31") // 01:30 IST next day
})

test("addDays crosses month and year boundaries", () => {
  expect(addDays("2026-12-30", 3)).toBe("2027-01-02")
  expect(addDays("2026-03-01", -1)).toBe("2026-02-28")
})

test("summarizes today's headcount and the last 7 days", () => {
  const s = summarizeAttendance([
    { attendance_date: "2026-12-30", status: "present", total_amount: 0.1 },
    { attendance_date: "2026-12-30", status: "half_day", total_amount: 0.2 },
    { attendance_date: "2026-12-30", status: "absent", total_amount: 0 },
    { attendance_date: "2026-12-24", status: "present", total_amount: 900 },
    { attendance_date: "2026-12-23", status: "present", total_amount: 5000 }, // 8 days ago: excluded
  ], "2026-12-30")
  expect(s.presentToday).toBe(2)
  expect(s.absentToday).toBe(1)
  expect(s.last7Days).toHaveLength(7)
  expect(s.last7Days[0]).toEqual({ day: "Thu", amount: 900 })
  expect(s.last7Days[6]).toEqual({ day: "Wed", amount: 0.3 }) // not 0.30000000000000004
  expect(s.last7DaysTotal).toBe(900.3)
})
