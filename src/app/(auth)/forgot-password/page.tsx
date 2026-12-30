import Link from "next/link"
import { SimpleForm } from "@/components/simple-form"
import { requestPasswordReset } from "../actions"

export default function ForgotPasswordPage() {
  return (
    <SimpleForm title="Reset your password" description="We'll email you a link to choose a new password."
      fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email", inputMode: "email", required: true }]}
      submitLabel="Send reset link" action={requestPasswordReset}>
      <p className="mt-4 text-center text-sm text-muted-foreground"><Link href="/login" className="font-medium text-foreground underline">Back to log in</Link></p>
    </SimpleForm>
  )
}
