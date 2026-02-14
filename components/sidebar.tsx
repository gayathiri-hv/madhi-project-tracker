"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, GanttChart, Columns3, ListTodo, Upload, X } from "lucide-react"

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/gantt", label: "Gantt Chart", icon: GanttChart },
  { href: "/kanban", label: "Kanban Board", icon: Columns3 },
  { href: "/tasks", label: "Task List", icon: ListTodo },
  { href: "/upload", label: "Upload Data", icon: Upload },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand */}
      <div className="flex items-center justify-between px-6 py-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Madhi</h1>
          <p className="text-xs text-sidebar-foreground/60">Project Tracker</p>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden rounded p-1 hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-madhi-yellow text-madhi-navy"
                  : "text-sidebar-foreground hover:bg-white/10"
              }`}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={onClose}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 lg:hidden">
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  )
}
