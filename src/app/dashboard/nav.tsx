"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { CalendarCheckIcon, HouseIcon, UsersIcon, WalletIcon } from "lucide-react"
import { cn } from "@/lib/utils"

const items = [
  { href: "/dashboard", label: "Home", icon: HouseIcon },
  { href: "/dashboard/workers", label: "Workers", icon: UsersIcon },
  { href: "/dashboard/attendance", label: "Attendance", icon: CalendarCheckIcon },
  { href: "/dashboard/payments", label: "Payments", icon: WalletIcon },
] as const

function useActive() {
  const path = usePathname()
  return (href: string) => (href === "/dashboard" ? path === href : path.startsWith(href))
}

export function SidebarNav() {
  const isActive = useActive()
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
          className={cn("flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            isActive(href) && "bg-sidebar-accent text-sidebar-accent-foreground")}>
          <Icon className="size-4" /> {label}
        </Link>
      ))}
    </nav>
  )
}

export function BottomNav() {
  const isActive = useActive()
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-4">
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} aria-current={isActive(href) ? "page" : undefined}
              className={cn("flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground", isActive(href) && "text-primary")}>
              <Icon className="size-5" /> {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
