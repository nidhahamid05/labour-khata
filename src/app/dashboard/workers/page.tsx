import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { createClient } from "@/lib/supabase/server"
import type { Worker } from "@/lib/types"
import { DeleteWorkerButton, WorkerDialog } from "./worker-dialog"

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })

export default function WorkersPage() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Workers</h1>
        <WorkerDialog />
      </div>
      <Suspense fallback={<WorkersSkeleton />}>
        <WorkerList />
      </Suspense>
    </div>
  )
}

async function WorkerList() {
  const supabase = await createClient()
  // RLS limits rows to the signed-in owner.
  const { data, error } = await supabase
    .from("workers")
    .select("id, owner_id, name, phone, daily_wage, created_at")
    .order("name")
    .returns<Worker[]>()

  if (error) return <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">Could not load workers. Please refresh.</p>
  if (!data.length) return <p className="py-10 text-center text-muted-foreground">No workers yet. Tap “Add worker” to get started.</p>

  return (
    <ul className="flex flex-col gap-2">
      {data.map((w) => (
        <li key={w.id} className="flex items-center gap-2 rounded-xl p-3 ring-1 ring-foreground/10">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{w.name}</p>
            <p className="text-sm text-muted-foreground">
              {inr.format(w.daily_wage)}/day{w.phone && <> · <a href={`tel:${w.phone}`} className="underline">{w.phone}</a></>}
            </p>
          </div>
          <WorkerDialog worker={w} />
          <DeleteWorkerButton id={w.id} name={w.name} />
        </li>
      ))}
    </ul>
  )
}

function WorkersSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading workers">
      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
    </div>
  )
}
