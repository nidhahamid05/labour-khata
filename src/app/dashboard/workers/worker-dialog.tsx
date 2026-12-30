"use client"

import { useActionState, useState, useTransition } from "react"
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FormState, Worker } from "@/lib/types"
import { deleteWorker, saveWorker } from "./actions"

export function WorkerDialog({ worker }: { worker?: Worker }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {worker ? (
        <DialogTrigger render={<Button variant="ghost" size="icon-lg" aria-label={`Edit ${worker.name}`} />}><PencilIcon /></DialogTrigger>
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
      <Field label="Name" name="name" error={errors?.name?.[0]}
        input={<Input id="name" name="name" defaultValue={worker?.name} required autoComplete="off" className="h-11" aria-invalid={!!errors?.name} aria-describedby="name-error" />} />
      <Field label="Phone (optional)" name="phone" error={errors?.phone?.[0]}
        input={<Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={worker?.phone ?? ""} className="h-11" aria-invalid={!!errors?.phone} aria-describedby="phone-error" />} />
      <Field label="Daily wage (₹)" name="daily_wage" error={errors?.daily_wage?.[0]}
        input={<Input id="daily_wage" name="daily_wage" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={worker?.daily_wage} required className="h-11" aria-invalid={!!errors?.daily_wage} aria-describedby="daily_wage-error" />} />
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

export function DeleteWorkerButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  const confirmDelete = () =>
    startTransition(async () => {
      const result = await deleteWorker(id)
      if (result?.ok) setOpen(false)
      else setError(result?.error)
    })

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(undefined) }}>
      <DialogTrigger render={<Button variant="ghost" size="icon-lg" aria-label={`Delete ${name}`} />}><Trash2Icon /></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Delete {name}?</DialogTitle></DialogHeader>
        <p className="text-muted-foreground">This cannot be undone.</p>
        {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" className="h-11" />}>Cancel</DialogClose>
          <Button variant="destructive" className="h-11" disabled={pending} onClick={confirmDelete}>{pending ? "Deleting…" : "Delete"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
