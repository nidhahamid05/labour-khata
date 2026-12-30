import { Suspense } from "react"
import Link from "next/link"
import { HardHatIcon, LogOutIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getBusiness, requireBusiness } from "@/lib/auth"
import { logout } from "../(auth)/actions"
import DashboardLoading from "./loading"
import { BottomNav, SidebarNav } from "./nav"

function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><HardHatIcon className="size-4" /></span>
      LabourKhata
    </Link>
  )
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex flex-1">
      <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col gap-6 border-r bg-sidebar p-4 md:flex">
        <Logo />
        <SidebarNav />
        <form action={logout} className="mt-auto">
          <Button type="submit" variant="ghost" className="h-10 w-full justify-start gap-3 px-3"><LogOutIcon /> Log out</Button>
        </form>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4 md:px-6">
            <div className="md:hidden"><Logo /></div>
            <p className="hidden min-w-0 truncate text-sm font-medium md:block"><Suspense><BusinessName /></Suspense></p>
            <form action={logout} className="ml-auto md:hidden">
              <Button type="submit" variant="ghost" size="icon-lg" aria-label="Log out"><LogOutIcon /></Button>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 p-4 pb-24 md:p-6">
          <Suspense fallback={<DashboardLoading />}><RequireBusiness>{children}</RequireBusiness></Suspense>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

// Server-side gate for every dashboard route: guests go to /login, users without a business to /onboarding.
async function RequireBusiness({ children }: { children: React.ReactNode }) {
  await requireBusiness()
  return children
}

async function BusinessName() {
  return (await getBusiness())?.name
}
