import { UsersIcon } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { today, workers } from "@/mocks/dashboard"
import { AttendanceList } from "./attendance-list"

export default function AttendancePage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold">Attendance</h1>
        <p className="text-sm text-muted-foreground">{today}</p>
      </div>
      {workers.length ? <AttendanceList workers={workers} /> : <EmptyState icon={UsersIcon} title="No workers to mark" description="Add workers first, then mark their attendance here every day." />}
    </div>
  )
}
