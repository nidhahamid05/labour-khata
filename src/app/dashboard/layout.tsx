import Link from "next/link"
import { LogOutIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { logout } from "../(auth)/actions"

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4">
          <Link href="/dashboard" className="font-semibold">LabourKhata</Link>
          <nav className="ml-auto flex items-center gap-1">
            <Button variant="ghost" className="h-10" nativeButton={false} render={<Link href="/dashboard/workers" />}>Workers</Button>
            <form action={logout}>
              <Button type="submit" variant="ghost" size="icon-lg" aria-label="Log out"><LogOutIcon /></Button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 p-4">{children}</main>
    </div>
  )
}
