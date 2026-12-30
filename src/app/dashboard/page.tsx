import Link from "next/link"
import { UsersIcon } from "lucide-react"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <Link href="/dashboard/workers">
        <Card className="transition-colors hover:bg-muted">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><UsersIcon className="size-5" /> Workers</CardTitle>
            <CardDescription>Add, edit and remove your workers.</CardDescription>
          </CardHeader>
        </Card>
      </Link>
    </div>
  )
}
