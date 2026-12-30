import { Suspense } from "react"
import { AuthForm } from "../auth-form"

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<AuthForm mode="login" />}>
      <Login searchParams={searchParams} />
    </Suspense>
  )
}

async function Login({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams
  return <AuthForm mode="login" linkError={error === "link"} />
}
