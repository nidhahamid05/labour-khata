import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { BuildingIcon, CalendarCheckIcon, ClockIcon, HandCoinsIcon, IndianRupeeIcon, PencilIcon, UserCheckIcon, UserPlusIcon, UsersIcon, UserXIcon, WalletIcon, type LucideIcon } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { EmptyState } from "@/components/empty-state"
import { getDashboardData, type ActivityItem } from "@/features/dashboard/queries"
import { formatLongDate } from "@/features/dashboard/summary"
import { inr } from "@/lib/utils"
import { ExpenseChart } from "./expense-chart"

const actions = [
  { href: "/dashboard/attendance", label: "Mark attendance", icon: CalendarCheckIcon },
  { href: "/dashboard/payments", label: "Pay wages", icon: WalletIcon },
  { href: "/dashboard/workers", label: "Add worker", icon: UserPlusIcon },
  { href: "/dashboard/payments", label: "Give advance", icon: HandCoinsIcon },
]

const activityIcon: Record<ActivityItem["kind"], LucideIcon> = {
  attendance: CalendarCheckIcon, payment: WalletIcon, worker: UserPlusIcon, business: BuildingIcon, other: PencilIcon,
}

export default async function DashboardPage() {
  const data = await getDashboardData()
  const stats = [
    { label: "Active workers", value: String(data.activeWorkers), icon: UsersIcon },
    { label: "Present today", value: String(data.presentToday), icon: UserCheckIcon },
    { label: "Absent today", value: String(data.absentToday), icon: UserXIcon },
    { label: "Wages, last 7 days", value: inr.format(data.last7DaysTotal), icon: IndianRupeeIcon },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Hi 👋</h1>
        <p className="text-sm text-muted-foreground">{formatLongDate(data.today)}</p>
      </div>

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} size="sm">
            <CardContent className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm text-muted-foreground">{label}<Icon className="size-4 text-primary" /></div>
              <p className="text-xl font-semibold tabular-nums md:text-2xl">{value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section aria-labelledby="quick-actions">
        <h2 id="quick-actions" className="mb-3 text-sm font-medium text-muted-foreground">Quick actions</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {actions.map(({ href, label, icon: Icon }) => (
            <Link key={label} href={href} className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl bg-secondary p-3 text-center text-sm font-medium text-secondary-foreground transition-colors hover:bg-primary hover:text-primary-foreground">
              <Icon className="size-6" /> {label}
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Labour expense</CardTitle>
            <CardDescription>Last 7 days · {inr.format(data.last7DaysTotal)}</CardDescription>
          </CardHeader>
          <CardContent>
            {data.last7DaysTotal > 0
              ? <ExpenseChart data={data.last7Days} />
              : <EmptyState icon={IndianRupeeIcon} title="No wages yet" description="Earnings appear here once you mark attendance." />}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Recent activity</CardTitle></CardHeader>
          <CardContent>
            {data.activity.length ? (
              <ul className="flex flex-col gap-4">
                {data.activity.map((a) => {
                  const Icon = activityIcon[a.kind]
                  return (
                    <li key={a.id} className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-4" /></span>
                      <p className="min-w-0 flex-1 truncate text-sm font-medium">{a.title}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">{formatDistanceToNow(a.created_at, { addSuffix: true })}</span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState icon={ClockIcon} title="No activity yet" description="Workers, attendance and payments you record will show up here." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
