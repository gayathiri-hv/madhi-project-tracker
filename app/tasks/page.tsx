"use client"

import { useState, useMemo, Fragment } from "react"
import { useData } from "@/lib/data-context"
import { Task, TaskStatus, Priority } from "@/lib/types"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { Upload, ChevronUp, ChevronDown, Search } from "lucide-react"
import Link from "next/link"

// --- Helpers ---

type SortKey =
  | "task_id"
  | "task_name"
  | "project"
  | "status"
  | "priority"
  | "assignee"
  | "due_date"
  | "completion_pct"
type SortDir = "asc" | "desc"

function statusBadge(status: TaskStatus) {
  const map: Record<TaskStatus, { bg: string; text: string }> = {
    "To Do": { bg: "#030213", text: "#fff" },
    "In Progress": { bg: "#FDB913", text: "#030213" },
    Done: { bg: "#22c55e", text: "#fff" },
    Blocked: { bg: "#E85D04", text: "#fff" },
  }
  const s = map[status]
  return (
    <Badge
      variant="outline"
      className="border-0"
      style={{ backgroundColor: s.bg, color: s.text }}
    >
      {status}
    </Badge>
  )
}

function priorityBadge(priority: Priority | null) {
  if (!priority) return <span className="text-muted-foreground text-xs">--</span>
  const map: Record<Priority, { bg: string; text: string }> = {
    High: { bg: "#FDB913", text: "#030213" },
    Medium: { bg: "#8C8B4B", text: "#fff" },
    Low: { bg: "#e5e7eb", text: "#374151" },
  }
  const s = map[priority]
  return (
    <Badge
      variant="outline"
      className="border-0"
      style={{ backgroundColor: s.bg, color: s.text }}
    >
      {priority}
    </Badge>
  )
}

function isOverdue(task: Task): boolean {
  if (task.status === "Done") return false
  if (!task.due_date) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = new Date(task.due_date)
  due.setHours(0, 0, 0, 0)
  return due < today
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "--"
  const d = new Date(dateStr)
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

const priorityOrder: Record<string, number> = { High: 0, Medium: 1, Low: 2 }
const statusOrder: Record<string, number> = {
  Blocked: 0,
  "In Progress": 1,
  "To Do": 2,
  Done: 3,
}

function compareTasks(a: Task, b: Task, key: SortKey, dir: SortDir): number {
  let cmp = 0
  switch (key) {
    case "task_id":
      cmp = a.task_id.localeCompare(b.task_id, undefined, { numeric: true })
      break
    case "task_name":
      cmp = a.task_name.localeCompare(b.task_name)
      break
    case "project":
      cmp = a.project.localeCompare(b.project)
      break
    case "status":
      cmp = (statusOrder[a.status] ?? 99) - (statusOrder[b.status] ?? 99)
      break
    case "priority":
      cmp =
        (priorityOrder[a.priority ?? ""] ?? 99) -
        (priorityOrder[b.priority ?? ""] ?? 99)
      break
    case "assignee":
      cmp = (a.assignee ?? "").localeCompare(b.assignee ?? "")
      break
    case "due_date":
      cmp = (a.due_date ?? "").localeCompare(b.due_date ?? "")
      break
    case "completion_pct":
      cmp = a.completion_pct - b.completion_pct
      break
  }
  return dir === "asc" ? cmp : -cmp
}

// --- Component ---

export default function TasksPage() {
  const { data, filteredTasks } = useData()

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<"All" | TaskStatus>("All")
  const [assigneeFilter, setAssigneeFilter] = useState("All")
  const [priorityFilter, setPriorityFilter] = useState<"All" | Priority>("All")
  const [sortKey, setSortKey] = useState<SortKey>("task_id")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Unique assignees
  const assignees = useMemo(() => {
    const set = new Set<string>()
    ;(data?.tasks ?? []).forEach((t) => {
      if (t.assignee) set.add(t.assignee)
    })
    return Array.from(set).sort()
  }, [data])

  // All tasks map (for dependency lookup)
  const allTasksMap = useMemo(() => {
    const map = new Map<string, Task>()
    ;(data?.tasks ?? []).forEach((t) => map.set(t.task_id, t))
    return map
  }, [data])

  // Filter + sort
  const displayedTasks = useMemo(() => {
    let tasks = filteredTasks

    // Search
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      tasks = tasks.filter(
        (t) =>
          t.task_name.toLowerCase().includes(q) ||
          t.task_id.toLowerCase().includes(q)
      )
    }

    // Status
    if (statusFilter !== "All") {
      tasks = tasks.filter((t) => t.status === statusFilter)
    }

    // Assignee
    if (assigneeFilter !== "All") {
      tasks = tasks.filter((t) => t.assignee === assigneeFilter)
    }

    // Priority
    if (priorityFilter !== "All") {
      tasks = tasks.filter((t) => t.priority === priorityFilter)
    }

    // Sort
    tasks = [...tasks].sort((a, b) => compareTasks(a, b, sortKey, sortDir))

    return tasks
  }, [filteredTasks, search, statusFilter, assigneeFilter, priorityFilter, sortKey, sortDir])

  // Toggle sort
  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir("asc")
    }
  }

  function SortArrow({ col }: { col: SortKey }) {
    if (sortKey !== col) return null
    return sortDir === "asc" ? (
      <ChevronUp className="inline h-3.5 w-3.5" />
    ) : (
      <ChevronDown className="inline h-3.5 w-3.5" />
    )
  }

  // Subtasks for a given task
  function getSubtasks(taskId: string): Task[] {
    return (data?.tasks ?? []).filter((t) => t.parent_task_id === taskId)
  }

  // --- Empty state: no data ---
  if (!data || data.tasks.length === 0) {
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
          <Upload className="h-4 w-4" />
          Go to Upload
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle>Task List</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              {/* Search */}
              <div className="relative w-64">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search tasks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8"
                />
              </div>
              {/* Status */}
              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as "All" | TaskStatus)}
              >
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Status</SelectItem>
                  <SelectItem value="To Do">To Do</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Done">Done</SelectItem>
                  <SelectItem value="Blocked">Blocked</SelectItem>
                </SelectContent>
              </Select>
              {/* Assignee */}
              <Select
                value={assigneeFilter}
                onValueChange={setAssigneeFilter}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Assignee" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Assignees</SelectItem>
                  {assignees.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {/* Priority */}
              <Select
                value={priorityFilter}
                onValueChange={(v) => setPriorityFilter(v as "All" | Priority)}
              >
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Priority</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {displayedTasks.length === 0 ? (
            <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
              No tasks match your filters
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {(
                      [
                        ["task_id", "Task ID"],
                        ["task_name", "Task Name"],
                        ["project", "Project"],
                        ["status", "Status"],
                        ["priority", "Priority"],
                        ["assignee", "Assignee"],
                        ["due_date", "Due Date"],
                        ["completion_pct", "Completion"],
                      ] as [SortKey, string][]
                    ).map(([key, label]) => (
                      <TableHead
                        key={key}
                        className="cursor-pointer select-none"
                        onClick={() => handleSort(key)}
                      >
                        {label} <SortArrow col={key} />
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedTasks.map((task) => {
                    const expanded = expandedId === task.task_id
                    const subtasks = getSubtasks(task.task_id)
                    const deps = task.depends_on
                      .map((id) => allTasksMap.get(id))
                      .filter(Boolean) as Task[]
                    const overdue = isOverdue(task)

                    return (
                      <Fragment key={task.task_id}>
                        <TableRow
                          className="cursor-pointer"
                          onClick={() =>
                            setExpandedId(expanded ? null : task.task_id)
                          }
                        >
                          <TableCell className="font-mono text-xs">
                            {task.task_id}
                          </TableCell>
                          <TableCell className="max-w-[250px] truncate font-medium">
                            {task.task_name}
                          </TableCell>
                          <TableCell>{task.project}</TableCell>
                          <TableCell>{statusBadge(task.status)}</TableCell>
                          <TableCell>{priorityBadge(task.priority)}</TableCell>
                          <TableCell>{task.assignee ?? "--"}</TableCell>
                          <TableCell>
                            <span
                              className={overdue ? "font-medium" : ""}
                              style={overdue ? { color: "#E85D04" } : undefined}
                            >
                              {formatDate(task.due_date)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-16 rounded-full bg-gray-200">
                                <div
                                  className="h-2 rounded-full"
                                  style={{
                                    width: `${task.completion_pct}%`,
                                    backgroundColor:
                                      task.completion_pct === 100
                                        ? "#22c55e"
                                        : "#030213",
                                  }}
                                />
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {task.completion_pct}%
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>

                        {expanded && (
                          <TableRow key={`${task.task_id}-expanded`}>
                            <TableCell colSpan={8} className="bg-muted/30 p-4">
                              <div className="space-y-3 text-sm">
                                {/* Subtasks */}
                                <div>
                                  <p className="mb-1 font-medium">Subtasks</p>
                                  {subtasks.length === 0 ? (
                                    <p className="text-muted-foreground text-xs">
                                      No subtasks
                                    </p>
                                  ) : (
                                    <ul className="space-y-1">
                                      {subtasks.map((st) => (
                                        <li
                                          key={st.task_id}
                                          className="flex items-center gap-2"
                                        >
                                          <span className="font-mono text-xs text-muted-foreground">
                                            {st.task_id}
                                          </span>
                                          <span>{st.task_name}</span>
                                          {statusBadge(st.status)}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                <Separator />

                                {/* Notes */}
                                <div>
                                  <p className="mb-1 font-medium">Notes</p>
                                  {task.notes ? (
                                    <p className="text-muted-foreground">
                                      {task.notes}
                                    </p>
                                  ) : (
                                    <p className="text-muted-foreground text-xs">
                                      No notes
                                    </p>
                                  )}
                                </div>

                                <Separator />

                                {/* Dependencies */}
                                <div>
                                  <p className="mb-1 font-medium">Dependencies</p>
                                  {deps.length === 0 ? (
                                    <p className="text-muted-foreground text-xs">
                                      No dependencies
                                    </p>
                                  ) : (
                                    <ul className="space-y-1">
                                      {deps.map((dep) => (
                                        <li
                                          key={dep.task_id}
                                          className="flex items-center gap-2"
                                        >
                                          <span className="font-mono text-xs text-muted-foreground">
                                            {dep.task_id}
                                          </span>
                                          <span>{dep.task_name}</span>
                                          {statusBadge(dep.status)}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
