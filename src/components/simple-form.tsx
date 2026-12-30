"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FormState } from "@/lib/types"

type Field = { name: string; label: string } & Pick<React.ComponentProps<"input">, "type" | "autoComplete" | "inputMode" | "required">

/** Card with a single-purpose form bound to a server action (reset password, onboarding…). */
export function SimpleForm({ title, description, fields, submitLabel, action, children }: {
  title: string
  description: string
  fields: Field[]
  submitLabel: string
  action: (state: FormState, formData: FormData) => Promise<FormState>
  children?: React.ReactNode
}) {
  const [state, formAction, pending] = useActionState(action, undefined)
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="flex flex-col gap-4" noValidate>
            {fields.map(({ name, label, ...input }) => (
              <div key={name} className="flex flex-col gap-2">
                <Label htmlFor={name}>{label}</Label>
                <Input id={name} name={name} className="h-11" {...input}
                  aria-invalid={!!state?.fieldErrors?.[name]} aria-describedby={`${name}-error`} />
                <p id={`${name}-error`} className="text-sm text-destructive">{state?.fieldErrors?.[name]?.[0]}</p>
              </div>
            ))}
            {state?.error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>}
            {state?.message && <p role="status" className="rounded-lg bg-muted p-3 text-sm">{state.message}</p>}
            <Button type="submit" className="h-11" disabled={pending}>{pending ? "Please wait…" : submitLabel}</Button>
          </form>
          {children}
        </CardContent>
      </Card>
    </main>
  )
}
