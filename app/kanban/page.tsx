"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useData } from "@/lib/data-context"
import { Task, TaskStatus } from "@/lib/types"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { KanbanCard } from "@/components/kanban-card"
import { Upload } from "lucide-react"

const COLUMNS: TaskStatus[] = ["To Do", "In Progress", "Done", "Blocked"]

const COLUMN_BG: Record<TaskStatus, string> = {
  "To Do": "bg-muted/40",
  "In Progress": "bg-muted/60",
  Done: "bg-muted/30",
  Blocked: "bg-muted/50",
}

export default function KanbanPage() {
  const { filteredTasks, data } = useData()
  const [assigneeFilter, setAssigneeFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")

  // Unique assignees
  const assignees = useMemo(() => {
    const set = new Set<string>()
    filteredTasks.forEach((t) => {
      if (t.assignee) set.add(t.assignee)
    })
    return Array.from(set).sort()
  }, [filteredTasks])

  // Build subtask lookup: parent_task_id -> child tasks
  const subtaskMap = useMemo(() => {
    const map = new Map<string, Task[]>()
    filteredTasks.forEach((t) => {
      if (t.parent_task_id) {
        const existing = map.get(t.parent_task_id) || []
        existing.push(t)
        map.set(t.parent_task_id, existing)
      }
    })
    return map
  }, [filteredTasks])

  // Apply filters
  const visibleTasks = useMemo(() => {
    return filteredTasks.filter((t) => {
      if (assigneeFilter !== "all" && t.assignee !== assigneeFilter) return false
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false
      return true
    })
  }, [filteredTasks, assigneeFilter, priorityFilter])

  // Group by status
  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      "To Do": [],
      "In Progress": [],
      Done: [],
      Blocked: [],
    }
    visibleTasks.forEach((t) => {
      if (map[t.status]) map[t.status].push(t)
    })
    return map
  }, [visibleTasks])

  // Empty state
  if (!data) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <Upload className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">No data uploaded yet</h2>
        <p className="text-sm text-muted-foreground">
          Upload an Excel file or load sample data to get started.
        </p>
        <Link
          href="/upload"
          className="mt-2 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white"
          style={{ backgroundColor: "#030213" }}
        >
          Go to Upload
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <h1 className="text-2xl font-bold">Kanban Board</h1>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Assignee" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Assignees</SelectItem>
            {assignees.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="High">High</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Kanban columns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {COLUMNS.map((status) => {
          const tasks = grouped[status]
          return (
            <div
              key={status}
              className={`flex flex-col rounded-lg border ${COLUMN_BG[status]} p-3`}
            >
              {/* Column header */}
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">{status}</h2>
                <Badge variant="secondary" className="text-xs">
                  {tasks.length}
                </Badge>
              </div>

              {/* Cards */}
              <div className="max-h-[calc(100vh-260px)] space-y-3 overflow-y-auto pr-1">
                {tasks.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No tasks
                  </p>
                ) : (
                  tasks.map((task) => (
                    <KanbanCard
                      key={task.task_id}
                      task={task}
                      subtasks={subtaskMap.get(task.task_id) || []}
                    />
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
