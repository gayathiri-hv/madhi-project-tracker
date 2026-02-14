"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Task } from "@/lib/types"

interface KanbanCardProps {
  task: Task
  subtasks: Task[]
}

const PRIORITY_COLORS: Record<string, string> = {
  High: "#FDB913",
  Medium: "#8C8B4B",
  Low: "#8A8A8A",
}

export function KanbanCard({ task, subtasks }: KanbanCardProps) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dueDate = task.due_date ? new Date(task.due_date) : null
  const isOverdue = dueDate && dueDate < today && task.status !== "Done"

  const completedSubtasks = subtasks.filter((s) => s.status === "Done").length
  const totalSubtasks = subtasks.length
  const subtaskPct = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0

  const formattedDue = dueDate
    ? dueDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : null

  return (
    <Card className="gap-0 py-3 transition-shadow hover:shadow-md">
      <CardContent className="space-y-2 px-4">
        {/* Task name + priority dot */}
        <div className="flex items-start gap-2">
          {task.priority && (
            <span
              className="mt-1.5 size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: PRIORITY_COLORS[task.priority] }}
              title={`${task.priority} priority`}
            />
          )}
          <span className="line-clamp-2 text-sm font-semibold leading-tight">
            {task.task_name}
          </span>
        </div>

        {/* Project badge + due date row */}
        <div className="flex items-center justify-between gap-2">
          <Badge
            className="text-[10px] font-semibold"
            style={
              task.project === "ICDS"
                ? { backgroundColor: "#030213", color: "#fff" }
                : { backgroundColor: "#FDB913", color: "#030213" }
            }
          >
            {task.project}
          </Badge>

          {formattedDue && (
            <span
              className="text-xs"
              style={isOverdue ? { color: "#E85D04", fontWeight: 600 } : { color: "#8A8A8A" }}
            >
              {formattedDue}
            </span>
          )}
        </div>

        {/* Assignee */}
        <p className="text-xs text-muted-foreground">
          {task.assignee || <span className="italic">Unassigned</span>}
        </p>

        {/* Subtask progress */}
        {totalSubtasks > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">
                Subtasks: {completedSubtasks}/{totalSubtasks}
              </span>
            </div>
            <Progress value={subtaskPct} className="h-1.5" />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
