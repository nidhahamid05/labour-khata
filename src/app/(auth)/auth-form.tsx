"use client"

import Link from "next/link"
import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FormState } from "@/lib/types"
import { login, signup } from "./actions"

export function AuthForm({ mode, linkError }: { mode: "login" | "signup"; linkError?: boolean }) {
  const isLogin = mode === "login"
  const [state, action, pending] = useActionState<FormState, FormData>(isLogin ? login : signup, undefined)

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">{isLogin ? "Log in to LabourKhata" : "Create your account"}</CardTitle>
          <CardDescription>Manage workers, attendance and payments.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={action} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required
                className="h-11" aria-invalid={!!state?.fieldErrors?.email} aria-describedby="email-error" />
              <p id="email-error" className="text-sm text-destructive">{state?.fieldErrors?.email?.[0]}</p>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {isLogin && <Link href="/forgot-password" className="text-sm text-muted-foreground underline">Forgot password?</Link>}
              </div>
              <Input id="password" name="password" type="password" required minLength={8}
                autoComplete={isLogin ? "current-password" : "new-password"}
                className="h-11" aria-invalid={!!state?.fieldErrors?.password} aria-describedby="password-error" />
              <p id="password-error" className="text-sm text-destructive">{state?.fieldErrors?.password?.[0]}</p>
            </div>
            {linkError && !state && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">That link is invalid or has expired. Please try again.</p>}
            {state?.error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>}
            {state?.message && <p role="status" className="rounded-lg bg-muted p-3 text-sm">{state.message}</p>}
            <Button type="submit" className="h-11" disabled={pending}>
              {pending ? "Please wait…" : isLogin ? "Log in" : "Sign up"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {isLogin ? "No account? " : "Already have an account? "}
            <Link href={isLogin ? "/signup" : "/login"} className="font-medium text-foreground underline">
              {isLogin ? "Sign up" : "Log in"}
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  )
}
