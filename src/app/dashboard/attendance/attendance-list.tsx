"use client"

import { useState } from "react"
import { CheckIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { AttendanceStatus, MockWorker } from "@/mocks/dashboard"

const options: { value: AttendanceStatus; label: string; active: string }[] = [
  { value: "present", label: "Present", active: "bg-primary text-primary-foreground" },
  { value: "half", label: "Half day", active: "bg-amber-400 text-amber-950" },
  { value: "absent", label: "Absent", active: "bg-destructive text-white" },
]

export function AttendanceList({ workers }: { workers: MockWorker[] }) {
  const [marks, setMarks] = useState(() => Object.fromEntries(workers.map((w) => [w.id, w.status])))
  const [saved, setSaved] = useState(false)
  const present = Object.values(marks).filter((s) => s !== "absent").length

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {workers.map((w) => (
          <li key={w.id} className="flex flex-col gap-3 rounded-xl p-3 ring-1 ring-foreground/10 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{w.name}</p>
              <p className="text-sm text-muted-foreground">{w.role}</p>
            </div>
            <div role="radiogroup" aria-label={`Attendance for ${w.name}`} className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1 sm:w-72">
              {options.map((o) => (
                <button key={o.value} type="button" role="radio" aria-checked={marks[w.id] === o.value}
                  onClick={() => { setMarks({ ...marks, [w.id]: o.value }); setSaved(false) }}
                  className={cn("h-10 rounded-md text-sm font-medium text-muted-foreground transition-colors", marks[w.id] === o.value && o.active)}>
                  {o.label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="sticky bottom-20 flex items-center gap-3 rounded-xl bg-background/95 p-3 ring-1 ring-foreground/10 backdrop-blur md:bottom-4">
        <p className="flex-1 text-sm"><span className="font-semibold">{present}</span> of {workers.length} present</p>
        {/* shortcut: local state only, nothing is stored; wire to a server action in Phase 2 */}
        <Button className="h-11 px-5" onClick={() => setSaved(true)}>{saved ? <><CheckIcon /> Saved</> : "Save attendance"}</Button>
      </div>
    </div>
  )
}
