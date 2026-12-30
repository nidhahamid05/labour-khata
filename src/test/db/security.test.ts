import type { PGlite } from "@electric-sql/pglite"
import { beforeAll, describe, expect, test } from "vitest"
import { asUser, createLocalDb } from "./local-db"

// Fixed IDs from supabase/seed.sql
const A = { user: "aaaaaaaa-0000-4000-8000-000000000001", biz: "aaaaaaaa-0000-4000-8000-0000000000b1", worker: "aaaaaaaa-0000-4000-8000-0000000000c1", worker2: "aaaaaaaa-0000-4000-8000-0000000000c2", project: "aaaaaaaa-0000-4000-8000-0000000000d1" }
const B = { user: "bbbbbbbb-0000-4000-8000-000000000001", biz: "bbbbbbbb-0000-4000-8000-0000000000b1", worker: "bbbbbbbb-0000-4000-8000-0000000000c1", project: "bbbbbbbb-0000-4000-8000-0000000000d1" }

let db: PGlite
beforeAll(async () => { db = await createLocalDb() }, 60_000)

const tables = ["businesses", "workers", "projects", "project_workers", "attendance", "payments", "settlements", "audit_logs"]

describe("business isolation (RLS)", () => {
  test.each(tables.flatMap((t) => [[A, t], [B, t]] as const))("owner %# sees only its own rows", async (owner, table) => {
    const rows = await asUser(db, owner.user, async (tx) => (await tx.query<{ business_id: string }>(
      `select ${table === "businesses" ? "id as business_id" : "business_id"} from public.${table}`)).rows)
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.business_id === owner.biz)).toBe(true)
  })

  test.each(tables)("anon cannot read %s", async (table) => {
    await expect(asUser(db, null, (tx) => tx.query(`select * from public.${table}`))).rejects.toThrow(/permission denied/)
  })

  test("B cannot insert a worker into A's business", async () => {
    await expect(asUser(db, B.user, (tx) => tx.query(
      "insert into public.workers (business_id, full_name, wage_rate) values ($1, 'Intruder', 100)", [A.biz]))).rejects.toThrow(/row-level security/)
  })

  test("B's updates and deletes of A's rows affect nothing", async () => {
    const counts = await asUser(db, B.user, async (tx) => [
      (await tx.query("update public.workers set full_name = 'Hacked' where id = $1", [A.worker])).affectedRows,
      (await tx.query("update public.businesses set name = 'Hacked' where id = $1", [A.biz])).affectedRows,
      (await tx.query("update public.payments set notes = 'x' where business_id = $1", [A.biz])).affectedRows,
    ])
    expect(counts).toEqual([0, 0, 0])
    await expect(asUser(db, B.user, (tx) => tx.query("delete from public.workers where id = $1", [A.worker]))).rejects.toThrow(/permission denied/)
  })

  test("B cannot attach A's worker to B's own business records", async () => {
    await expect(asUser(db, B.user, (tx) => tx.query(
      "insert into public.attendance (business_id, worker_id, attendance_date, status, day_fraction) values ($1, $2, '2026-12-20', 'present', 1)",
      [B.biz, A.worker]))).rejects.toThrow()
    await expect(asUser(db, B.user, (tx) => tx.query(
      "insert into public.payments (business_id, worker_id, amount, payment_type) values ($1, $2, 100, 'advance')",
      [B.biz, A.worker]))).rejects.toThrow(/foreign key/)
    await expect(asUser(db, B.user, (tx) => tx.query(
      "insert into public.project_workers (business_id, project_id, worker_id) values ($1, $2, $3)",
      [B.biz, B.project, A.worker]))).rejects.toThrow(/foreign key/)
  })

  test("a user cannot create a business for someone else, or a second business", async () => {
    await expect(asUser(db, B.user, (tx) => tx.query(
      "insert into public.businesses (owner_id, name) values ($1, 'Fake')", [A.user]))).rejects.toThrow(/row-level security/)
    await expect(asUser(db, B.user, (tx) => tx.query(
      "insert into public.businesses (name) values ('Second')"))).rejects.toThrow(/unique/)
  })

  test("a user cannot move their worker into another business", async () => {
    await expect(asUser(db, A.user, (tx) => tx.query(
      "update public.workers set business_id = $1 where id = $2", [B.biz, A.worker]))).rejects.toThrow()
  })

  test("clients cannot write settlements or audit logs", async () => {
    await expect(asUser(db, A.user, (tx) => tx.query(
      "insert into public.settlements (business_id, worker_id, period_start, period_end, receipt_number) values ($1, $2, '2026-12-20', '2026-12-21', 'X')",
      [A.biz, A.worker2]))).rejects.toThrow(/permission denied/)
    await expect(asUser(db, A.user, (tx) => tx.query("delete from public.audit_logs"))).rejects.toThrow(/permission denied/)
  })

  test("new users onboard with their own business and an audit entry", async () => {
    const id = "cccccccc-0000-4000-8000-000000000001"
    await db.query("insert into auth.users (id, email) values ($1, 'new@example.com')", [id])
    const logs = await asUser(db, id, async (tx) => {
      await tx.query("insert into public.businesses (name) values ('New Biz')")
      return (await tx.query<{ actor_id: string }>("select actor_id from public.audit_logs")).rows
    })
    expect(logs).toEqual([{ actor_id: id }])
  })
})

describe("financial integrity", () => {
  test("attendance snapshots worker rates and ignores client-supplied rates", async () => {
    await expect(asUser(db, A.user, (tx) => tx.query(
      "insert into public.attendance (business_id, worker_id, attendance_date, status, day_fraction, applied_wage_rate) values ($1, $2, '2026-12-20', 'present', 1, 99999)",
      [A.biz, A.worker2]))).rejects.toThrow(/permission denied/)

    const row = await asUser(db, A.user, async (tx) => {
      await tx.query("insert into public.attendance (business_id, worker_id, attendance_date, status, day_fraction, overtime_hours) values ($1, $2, '2026-12-20', 'half_day', 0.5, 1.5)", [A.biz, A.worker2])
      await tx.query("update public.workers set wage_rate = 700 where id = $1", [A.worker2])
      await tx.query("update public.attendance set notes = 'edited' where worker_id = $1 and attendance_date = '2026-12-20'", [A.worker2])
      return (await tx.query("select applied_wage_rate, regular_amount, overtime_amount, total_amount from public.attendance where worker_id = $1 and attendance_date = '2026-12-20'", [A.worker2])).rows[0]
    })
    // 0.5 × 600 = 300; 1.5 × 80 = 120 — old rate kept after the wage rise.
    expect(row).toEqual({ applied_wage_rate: "600.00", regular_amount: "300.00", overtime_amount: "120.00", total_amount: "420.00" })
  })

  test("duplicate attendance for the same worker and day is rejected", async () => {
    await expect(asUser(db, A.user, (tx) => tx.query(
      "insert into public.attendance (business_id, worker_id, attendance_date, status, day_fraction) values ($1, $2, '2026-12-01', 'present', 1)",
      [A.biz, A.worker2]))).rejects.toThrow(/unique/)
  })

  test("status and fraction must agree; absent workers get no overtime", async () => {
    const insert = (status: string, fraction: number, ot = 0) => asUser(db, A.user, (tx) => tx.query(
      "insert into public.attendance (business_id, worker_id, attendance_date, status, day_fraction, overtime_hours) values ($1, $2, '2026-12-21', $3, $4, $5)",
      [A.biz, A.worker2, status, fraction, ot]))
    await expect(insert("present", 0.5)).rejects.toThrow(/check/)
    await expect(insert("absent", 0, 2)).rejects.toThrow(/check/)
    await expect(insert("custom", 1)).rejects.toThrow(/check/)
    await expect(insert("custom", 0.75)).resolves.toBeDefined()
  })

  test("overlapping confirmed settlements are rejected; cancelled ones don't block", async () => {
    const settle = (start: string, end: string, status = "confirmed", receipt = "T-2") => db.transaction(async (tx) => {
      await tx.query(
        "insert into public.settlements (business_id, worker_id, period_start, period_end, status, receipt_number) values ($1, $2, $3, $4, $5, $6)",
        [A.biz, A.worker, start, end, status, receipt])
      await tx.rollback()
    })
    await expect(settle("2026-12-07", "2026-12-10")).rejects.toThrow(/settlements_no_overlap/)
    await expect(settle("2026-11-25", "2026-12-01")).rejects.toThrow(/settlements_no_overlap/)
    await expect(settle("2026-12-08", "2026-12-14")).resolves.toBeUndefined()
    await expect(settle("2026-12-01", "2026-12-07", "cancelled")).resolves.toBeUndefined()
    await expect(settle("2026-12-08", "2026-12-14", "confirmed", "TEST-0001")).rejects.toThrow(/unique/)
  })

  test("attendance inside a confirmed settlement is locked", async () => {
    await expect(asUser(db, A.user, (tx) => tx.query(
      "update public.attendance set status = 'absent', day_fraction = 0, overtime_hours = 0 where worker_id = $1 and attendance_date = '2026-12-01'", [A.worker]))).rejects.toThrow(/locked/)
    await expect(asUser(db, A.user, (tx) => tx.query(
      "update public.attendance set attendance_date = '2026-12-03' where worker_id = $1 and attendance_date = '2026-12-08'", [A.worker]))).rejects.toThrow(/permission denied/)
    await expect(asUser(db, A.user, (tx) => tx.query(
      "insert into public.attendance (business_id, worker_id, attendance_date, status, day_fraction) values ($1, $2, '2026-12-04', 'present', 1)", [A.biz, A.worker]))).rejects.toThrow(/locked/)
    // Outside the settled period edits are fine.
    await expect(asUser(db, A.user, (tx) => tx.query(
      "update public.attendance set status = 'half_day', day_fraction = 0.5 where worker_id = $1 and attendance_date = '2026-12-08'", [A.worker]))).resolves.toBeDefined()
  })

  test("payments are append-only: no edits, no deletes, one-way cancellation", async () => {
    await expect(asUser(db, A.user, (tx) => tx.query("update public.payments set amount = 1 where business_id = $1", [A.biz]))).rejects.toThrow(/permission denied/)
    await expect(asUser(db, A.user, (tx) => tx.query("delete from public.payments where business_id = $1", [A.biz]))).rejects.toThrow(/permission denied/)
    await expect(asUser(db, A.user, (tx) => tx.query("update public.payments set cancelled_at = now() where business_id = $1", [A.biz]))).rejects.toThrow(/check/)
    await expect(asUser(db, A.user, async (tx) => {
      await tx.query("update public.payments set cancelled_at = now(), cancellation_reason = 'wrong worker' where business_id = $1 and payment_type = 'advance'", [A.biz])
      await tx.query("update public.payments set cancelled_at = null where business_id = $1 and payment_type = 'advance'", [A.biz])
    })).rejects.toThrow(/cannot be restored/)
  })

  test("non-daily workers are refused attendance until their rules exist", async () => {
    await expect(asUser(db, A.user, async (tx) => {
      const { rows } = await tx.query<{ id: string }>("insert into public.workers (business_id, full_name, wage_type, wage_rate) values ($1, 'Monthly Person', 'monthly', 20000) returning id", [A.biz])
      await tx.query("insert into public.attendance (business_id, worker_id, attendance_date, status, day_fraction) values ($1, $2, '2026-12-20', 'present', 1)", [A.biz, rows[0].id])
    })).rejects.toThrow(/daily-wage/)
  })
})
