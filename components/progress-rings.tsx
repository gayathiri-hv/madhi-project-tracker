"use client"

import { RadialBarChart, RadialBar, ResponsiveContainer } from "recharts"
import { Task } from "@/lib/types"
import { getCompletionPct } from "@/lib/dashboard-utils"

interface ProgressRingsProps {
  allTasks: Task[]
}

function RingChart({ label, pct }: { label: string; pct: number }) {
  const data = [
    { name: "track", value: 100, fill: "#F0F0F0" },
    { name: "progress", value: pct, fill: "#FDB913" },
  ]

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-40 w-40">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="70%"
            outerRadius="90%"
            barSize={12}
            data={data}
            startAngle={90}
            endAngle={-270}
          >
            <RadialBar
              dataKey="value"
              cornerRadius={6}
              background={false}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold">{pct}%</span>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-muted-foreground">{label}</p>
    </div>
  )
}

export function ProgressRings({ allTasks }: ProgressRingsProps) {
  const icdsTasks = allTasks.filter((t) => t.project === "ICDS")
  const smcTasks = allTasks.filter((t) => t.project === "SMC")

  const icdsPct = getCompletionPct(icdsTasks)
  const smcPct = getCompletionPct(smcTasks)

  const hasIcds = icdsTasks.length > 0
  const hasSmc = smcTasks.length > 0

  if (allTasks.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No task data available
      </div>
    )
  }

  return (
    <div className="flex items-center justify-around py-4">
      {hasIcds && <RingChart label="ICDS Completion" pct={icdsPct} />}
      {hasSmc && <RingChart label="SMC Completion" pct={smcPct} />}
    </div>
  )
}
