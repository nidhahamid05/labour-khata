import { SimpleForm } from "@/components/simple-form"
import { updatePassword } from "../(auth)/actions"

// Reached from the reset email (via /auth/confirm, which signs the user in). proxy.ts sends guests to /login.
export default function ResetPasswordPage() {
  return (
    <SimpleForm title="Choose a new password" description="Use at least 8 characters."
      fields={[
        { name: "password", label: "New password", type: "password", autoComplete: "new-password", required: true },
        { name: "confirm", label: "Confirm new password", type: "password", autoComplete: "new-password", required: true },
      ]}
      submitLabel="Save password" action={updatePassword} />
  )
}
