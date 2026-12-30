import { WalletIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/empty-state"
import { inr } from "@/lib/utils"
import { payments } from "@/mocks/dashboard"

export default function PaymentsPage() {
  const total = (status: "paid" | "pending") => payments.filter((p) => p.status === status).reduce((s, p) => s + p.amount, 0)
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Payments</h1>
      <div className="grid grid-cols-2 gap-3">
        <Card size="sm"><CardContent><p className="text-sm text-muted-foreground">Paid this week</p><p className="text-xl font-semibold tabular-nums">{inr.format(total("paid"))}</p></CardContent></Card>
        <Card size="sm"><CardContent><p className="text-sm text-muted-foreground">Pending</p><p className="text-xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">{inr.format(total("pending"))}</p></CardContent></Card>
      </div>
      {payments.length ? (
        <ul className="flex flex-col gap-2">
          {payments.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-xl p-3 ring-1 ring-foreground/10">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.workerName}</p>
                <p className="text-sm text-muted-foreground">{p.kind === "advance" ? "Advance" : "Wage"} · {p.date}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <p className="font-semibold tabular-nums">{inr.format(p.amount)}</p>
                <Badge variant={p.status === "paid" ? "secondary" : "outline"}>{p.status === "paid" ? "Paid" : "Pending"}</Badge>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={WalletIcon} title="No payments yet" description="Wages and advances you pay will be listed here." />
      )}
    </div>
  )
}
