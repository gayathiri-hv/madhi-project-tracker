"use client"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { WorkloadEntry } from "@/lib/dashboard-utils"

interface WorkloadChartProps {
  data: WorkloadEntry[]
}

export function WorkloadChart({ data }: WorkloadChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No assignee data available
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(data.length * 48, 200)}>
      <BarChart data={data} layout="vertical" margin={{ left: 20, right: 20, top: 5, bottom: 5 }}>
        <XAxis type="number" allowDecimals={false} />
        <YAxis type="category" dataKey="assignee" width={100} tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar dataKey="toDo" name="To Do" stackId="a" fill="#030213" />
        <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#FDB913" />
        <Bar dataKey="done" name="Done" stackId="a" fill="#22c55e" />
        <Bar dataKey="blocked" name="Blocked" stackId="a" fill="#E85D04" />
      </BarChart>
    </ResponsiveContainer>
  )
}
