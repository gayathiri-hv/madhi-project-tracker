"use client"

import { useData } from "@/lib/data-context"
import {
  getOverdueTasks,
  getUpcomingTasks,
  getCompletionPct,
  getWorkloadByAssignee,
} from "@/lib/dashboard-utils"
import { StatCard } from "@/components/stat-card"
import { WorkloadChart } from "@/components/workload-chart"
import { ProgressRings } from "@/components/progress-rings"
import { OverdueTable } from "@/components/overdue-table"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { ListTodo, CheckCircle, AlertTriangle, Clock, Upload } from "lucide-react"
import Link from "next/link"

export default function DashboardPage() {
  const { data, filteredTasks } = useData()

  // Empty state
  if (!data || data.tasks.length === 0) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <Upload className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">No data uploaded yet</h2>
        <p className="text-sm text-muted-foreground">
          Upload an Excel file to get started with your project dashboard.
        </p>
        <Link
          href="/upload"
          className="mt-2 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white"
          style={{ backgroundColor: "#030213" }}
        >
          <Upload className="h-4 w-4" />
          Go to Upload
        </Link>
      </div>
    )
  }

  const overdueTasks = getOverdueTasks(filteredTasks)
  const upcomingTasks = getUpcomingTasks(filteredTasks)
  const completionPct = getCompletionPct(filteredTasks)
  const workloadData = getWorkloadByAssignee(filteredTasks)

  return (
    <div className="space-y-5">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={ListTodo}
          title="Total Tasks"
          value={filteredTasks.length}
          subtitle="across all statuses"
          accentColor="#030213"
        />
        <StatCard
          icon={CheckCircle}
          title="Completion"
          value={`${completionPct}%`}
          subtitle={`${filteredTasks.filter((t) => t.status === "Done").length} of ${filteredTasks.length} done`}
          accentColor="#22c55e"
        />
        <StatCard
          icon={AlertTriangle}
          title="Overdue Tasks"
          value={overdueTasks.length}
          subtitle={overdueTasks.length > 0 ? "need attention" : "all on track"}
          accentColor="#E85D04"
        />
        <StatCard
          icon={Clock}
          title="Upcoming This Week"
          value={upcomingTasks.length}
          subtitle="due in next 7 days"
          accentColor="#FDB913"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Workload by Assignee</CardTitle>
          </CardHeader>
          <CardContent>
            <WorkloadChart data={workloadData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <ProgressRings allTasks={data.tasks} />
          </CardContent>
        </Card>
      </div>

      {/* Overdue Table */}
      <Card>
        <CardHeader>
          <CardTitle>Overdue Tasks</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <OverdueTable tasks={overdueTasks} />
        </CardContent>
      </Card>
    </div>
  )
}
