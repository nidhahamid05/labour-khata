"use client"

import { useActionState, useState, useTransition } from "react"
import { PencilIcon, PlusIcon, UserCheckIcon, UserXIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FormState, Worker } from "@/lib/types"
import { saveWorker, setWorkerActive } from "./actions"

export function WorkerDialog({ worker }: { worker?: Worker }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {worker ? (
        <DialogTrigger render={<Button variant="ghost" size="icon-lg" aria-label={`Edit ${worker.full_name}`} />}><PencilIcon /></DialogTrigger>
      ) : (
        <DialogTrigger render={<Button className="h-10" />}><PlusIcon /> Add worker</DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader><DialogTitle>{worker ? "Edit worker" : "Add worker"}</DialogTitle></DialogHeader>
        <WorkerForm worker={worker} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

// Mounted only while the dialog is open, so form state resets each time.
function WorkerForm({ worker, onSaved }: { worker?: Worker; onSaved: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await saveWorker(worker?.id ?? null, prev, formData)
    if (result?.ok) onSaved()
    return result
  }, undefined)
  const errors = state?.fieldErrors

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <Field label="Name" name="full_name" error={errors?.full_name?.[0]}
        input={<Input id="full_name" name="full_name" defaultValue={worker?.full_name} required autoComplete="off" className="h-11" aria-invalid={!!errors?.full_name} aria-describedby="full_name-error" />} />
      <Field label="Phone (optional)" name="phone" error={errors?.phone?.[0]}
        input={<Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={worker?.phone ?? ""} className="h-11" aria-invalid={!!errors?.phone} aria-describedby="phone-error" />} />
      <Field label="Daily wage (₹)" name="wage_rate" error={errors?.wage_rate?.[0]}
        input={<Input id="wage_rate" name="wage_rate" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={worker?.wage_rate} required className="h-11" aria-invalid={!!errors?.wage_rate} aria-describedby="wage_rate-error" />} />
      {state?.error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>}
      <DialogFooter>
        <DialogClose render={<Button variant="outline" className="h-11" />}>Cancel</DialogClose>
        <Button type="submit" className="h-11" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </DialogFooter>
    </form>
  )
}

function Field({ label, name, error, input }: { label: string; name: string; error?: string; input: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      {input}
      <p id={`${name}-error`} className="text-sm text-destructive">{error}</p>
    </div>
  )
}

export function ToggleWorkerButton({ worker }: { worker: Worker }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()
  const { full_name: name, is_active: active } = worker

  const confirm = () =>
    startTransition(async () => {
      const result = await setWorkerActive(worker.id, !active)
      if (result?.ok) setOpen(false)
      else setError(result?.error)
    })

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(undefined) }}>
      <DialogTrigger render={<Button variant="ghost" size="icon-lg" aria-label={`${active ? "Deactivate" : "Reactivate"} ${name}`} />}>
        {active ? <UserXIcon /> : <UserCheckIcon />}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{active ? `Deactivate ${name}?` : `Reactivate ${name}?`}</DialogTitle></DialogHeader>
        <p className="text-muted-foreground">
          {active ? "They will be hidden from attendance. Their attendance and payment history is kept." : "They will appear in attendance again."}
        </p>
        {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" className="h-11" />}>Cancel</DialogClose>
          <Button variant={active ? "destructive" : "default"} className="h-11" disabled={pending} onClick={confirm}>
            {pending ? "Saving…" : active ? "Deactivate" : "Reactivate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
