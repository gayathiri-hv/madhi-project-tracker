"use client"

import { Menu } from "lucide-react"
import { useData } from "@/lib/data-context"
import { ProjectToggle } from "./project-toggle"

interface HeaderProps {
  onMenuClick: () => void
}

function formatUploadTime(isoString: string | null | undefined): string {
  if (!isoString) return "No data uploaded"
  const date = new Date(isoString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHrs = Math.floor(diffMin / 60)
  const diffDays = Math.floor(diffHrs / 24)

  if (diffMin < 1) return "Updated just now"
  if (diffMin < 60) return `Updated ${diffMin}m ago`
  if (diffHrs < 24) return `Updated ${diffHrs}h ago`
  if (diffDays < 7) return `Updated ${diffDays}d ago`
  return `Updated ${date.toLocaleDateString()}`
}

export function Header({ onMenuClick }: HeaderProps) {
  const { data } = useData()

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background px-4 py-3 sm:px-6">
      {/* Left: hamburger (mobile only) */}
      <button
        onClick={onMenuClick}
        className="lg:hidden rounded p-1.5 hover:bg-muted"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Center: project toggle */}
      <div className="flex flex-1 justify-center">
        <ProjectToggle />
      </div>

      {/* Right: upload timestamp */}
      <span className="hidden text-xs text-muted-foreground sm:block whitespace-nowrap">
        {formatUploadTime(data?.uploadedAt)}
      </span>
    </header>
  )
}
