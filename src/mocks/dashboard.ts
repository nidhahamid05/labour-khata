// Phase 1 mock data for UI only. Replace imports of this file with real services; nothing here is persisted.

export type AttendanceStatus = "present" | "half" | "absent"

export type MockWorker = { id: string; name: string; role: string; dailyWage: number; status: AttendanceStatus; balanceDue: number }

export type Payment = { id: string; workerName: string; amount: number; kind: "wage" | "advance"; status: "paid" | "pending"; date: string }

// Fixed so the mock UI matches the mock records below.
export const today = "Wednesday, 30 December"

export const workers: MockWorker[] = [
  { id: "w1", name: "Ramesh Kumar", role: "Mason", dailyWage: 900, status: "present", balanceDue: 2700 },
  { id: "w2", name: "Suresh Yadav", role: "Helper", dailyWage: 600, status: "present", balanceDue: 0 },
  { id: "w3", name: "Anita Devi", role: "Helper", dailyWage: 600, status: "half", balanceDue: 1500 },
  { id: "w4", name: "Mohammed Irfan", role: "Carpenter", dailyWage: 1000, status: "present", balanceDue: 4000 },
  { id: "w5", name: "Gopal Singh", role: "Electrician", dailyWage: 1100, status: "absent", balanceDue: 0 },
  { id: "w6", name: "Lakshmi Bai", role: "Helper", dailyWage: 600, status: "present", balanceDue: 1200 },
]

export const payments: Payment[] = [
  { id: "p1", workerName: "Suresh Yadav", amount: 3600, kind: "wage", status: "paid", date: "29 Dec" },
  { id: "p2", workerName: "Ramesh Kumar", amount: 1000, kind: "advance", status: "paid", date: "29 Dec" },
  { id: "p3", workerName: "Mohammed Irfan", amount: 4000, kind: "wage", status: "pending", date: "30 Dec" },
  { id: "p4", workerName: "Anita Devi", amount: 1500, kind: "wage", status: "pending", date: "30 Dec" },
  { id: "p5", workerName: "Lakshmi Bai", amount: 1200, kind: "wage", status: "pending", date: "30 Dec" },
]
