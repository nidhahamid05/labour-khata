import { Suspense } from "react"
import { redirect } from "next/navigation"
import { SimpleForm } from "@/components/simple-form"
import { getBusiness, getUserId } from "@/lib/auth"
import { createBusiness } from "./actions"

export default function OnboardingPage() {
  return (
    <Suspense>
      <Onboarding />
    </Suspense>
  )
}

async function Onboarding() {
  if (!(await getUserId())) redirect("/login")
  if (await getBusiness()) redirect("/dashboard")
  return (
    <SimpleForm title="Set up your business" description="This name appears on receipts and payment messages."
      fields={[
        { name: "name", label: "Business name", autoComplete: "organization", required: true },
        { name: "phone", label: "Business phone (optional)", type: "tel", inputMode: "tel", autoComplete: "tel" },
      ]}
      submitLabel="Continue" action={createBusiness} />
  )
}
