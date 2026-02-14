"use client"

import { Card, CardContent } from "@/components/ui/card"
import { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface StatCardProps {
  icon: LucideIcon
  title: string
  value: number | string
  subtitle?: string
  accentColor?: string
}

export function StatCard({ icon: Icon, title, value, subtitle, accentColor }: StatCardProps) {
  return (
    <Card className="py-4">
      <CardContent className="flex items-center gap-4">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
            accentColor ? "" : "bg-muted"
          )}
          style={accentColor ? { backgroundColor: accentColor + "1a" } : undefined}
        >
          <Icon
            className="h-5 w-5"
            style={accentColor ? { color: accentColor } : undefined}
          />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold leading-tight">{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
