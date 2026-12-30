import { Suspense } from "react"
import { UsersIcon } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { createClient } from "@/lib/supabase/server"
import { ToggleWorkerButton, WorkerDialog } from "./worker-dialog"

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
  // RLS limits rows to the signed-in owner's business.
  const { data, error } = await supabase
    .from("workers")
    .select("id, full_name, phone, wage_rate, is_active")
    .order("is_active", { ascending: false })
    .order("full_name")

  if (error) return <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">Could not load workers. Please refresh.</p>
  if (!data.length) return <EmptyState icon={UsersIcon} title="No workers yet" description="Tap “Add worker” to get started." />

  return (
    <ul className="flex flex-col gap-2">
      {data.map((w) => (
        <li key={w.id} className="flex items-center gap-2 rounded-xl p-3 ring-1 ring-foreground/10">
          <div className={`min-w-0 flex-1 ${w.is_active ? "" : "opacity-60"}`}>
            <p className="flex items-center gap-2 font-medium"><span className="truncate">{w.full_name}</span>{!w.is_active && <Badge variant="outline">Inactive</Badge>}</p>
            <p className="text-sm text-muted-foreground">
              {inr.format(w.wage_rate)}/day{w.phone && <> · <a href={`tel:${w.phone}`} className="underline">{w.phone}</a></>}
            </p>
          </div>
          <WorkerDialog worker={w} />
          <ToggleWorkerButton worker={w} />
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
