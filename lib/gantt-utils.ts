import { Task } from "./types"

export type ViewMode = "week" | "month" | "quarter"

export interface GanttBar {
  taskId: string
  taskName: string
  assignee: string | null
  project: string
  startDate: Date
  endDate: Date
  progress: number // 0-1
  isOverdue: boolean
  status: string
  dependencies: string[]
  parentTaskId: string | null
  depth: number // 0 = top-level, 1 = subtask
}

/**
 * Parse a date string (YYYY-MM-DD or similar) into a Date object.
 * Returns null if invalid.
 */
function parseDate(dateStr: string | null): Date | null {
  if (!dateStr) return null
  const d = new Date(dateStr)
  return isNaN(d.getTime()) ? null : d
}

/**
 * Transform Task[] into GanttBar[] for rendering.
 */
export function tasksToGanttBars(tasks: Task[]): GanttBar[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Build a set of task IDs for quick lookup
  const taskIdSet = new Set(tasks.map((t) => t.task_id))

  // Build depth map: tasks with parent_task_id get depth 1
  const depthMap = new Map<string, number>()
  tasks.forEach((t) => {
    depthMap.set(t.task_id, t.parent_task_id && taskIdSet.has(t.parent_task_id) ? 1 : 0)
  })

  // Sort: parent tasks first, then subtasks grouped under their parent
  const sorted = sortTasksHierarchically(tasks, taskIdSet)

  return sorted.map((task) => {
    const dueDate = parseDate(task.due_date)
    let startDate = parseDate(task.start_date)

    // Default: if no start_date, use due_date - 7 days
    if (!startDate && dueDate) {
      startDate = new Date(dueDate)
      startDate.setDate(startDate.getDate() - 7)
    }

    // Fallback if both are null
    if (!startDate) startDate = new Date(today)
    const endDate = dueDate || new Date(startDate.getTime() + 7 * 86400000)

    // Ensure start is before end
    if (startDate > endDate) {
      startDate = new Date(endDate)
      startDate.setDate(startDate.getDate() - 7)
    }

    const isOverdue =
      task.status !== "Done" && endDate < today

    return {
      taskId: task.task_id,
      taskName: task.task_name,
      assignee: task.assignee,
      project: task.project,
      startDate,
      endDate,
      progress: task.completion_pct / 100,
      isOverdue,
      status: task.status,
      dependencies: task.depends_on.filter((id) => taskIdSet.has(id)),
      parentTaskId: task.parent_task_id,
      depth: depthMap.get(task.task_id) || 0,
    }
  })
}

/**
 * Sort tasks so subtasks appear right after their parent.
 */
function sortTasksHierarchically(tasks: Task[], taskIdSet: Set<string>): Task[] {
  const parentTasks = tasks.filter(
    (t) => !t.parent_task_id || !taskIdSet.has(t.parent_task_id)
  )
  const childrenMap = new Map<string, Task[]>()
  tasks.forEach((t) => {
    if (t.parent_task_id && taskIdSet.has(t.parent_task_id)) {
      const arr = childrenMap.get(t.parent_task_id) || []
      arr.push(t)
      childrenMap.set(t.parent_task_id, arr)
    }
  })

  const result: Task[] = []
  parentTasks.forEach((parent) => {
    result.push(parent)
    const children = childrenMap.get(parent.task_id)
    if (children) result.push(...children)
  })
  return result
}

/**
 * Compute the overall date range for the Gantt chart.
 */
export function computeDateRange(bars: GanttBar[]): { minDate: Date; maxDate: Date } {
  if (bars.length === 0) {
    const now = new Date()
    return {
      minDate: new Date(now.getFullYear(), now.getMonth(), 1),
      maxDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
    }
  }

  let min = bars[0].startDate
  let max = bars[0].endDate

  bars.forEach((b) => {
    if (b.startDate < min) min = b.startDate
    if (b.endDate > max) max = b.endDate
  })

  // Add padding: 3 days before and 7 days after
  const minDate = new Date(min)
  minDate.setDate(minDate.getDate() - 3)
  const maxDate = new Date(max)
  maxDate.setDate(maxDate.getDate() + 7)

  return { minDate, maxDate }
}

/**
 * Generate timeline column headers based on view mode.
 */
export interface TimelineColumn {
  label: string
  startDate: Date
  endDate: Date
}

export function generateTimelineColumns(
  minDate: Date,
  maxDate: Date,
  viewMode: ViewMode
): TimelineColumn[] {
  const columns: TimelineColumn[] = []
  const current = new Date(minDate)

  if (viewMode === "week") {
    // Align to Monday
    const day = current.getDay()
    const diff = day === 0 ? -6 : 1 - day
    current.setDate(current.getDate() + diff)

    while (current < maxDate) {
      const weekStart = new Date(current)
      const weekEnd = new Date(current)
      weekEnd.setDate(weekEnd.getDate() + 6)
      const monthName = weekStart.toLocaleDateString("en-US", { month: "short" })
      columns.push({
        label: `${monthName} ${weekStart.getDate()}`,
        startDate: weekStart,
        endDate: weekEnd,
      })
      current.setDate(current.getDate() + 7)
    }
  } else if (viewMode === "month") {
    current.setDate(1)
    while (current < maxDate) {
      const monthStart = new Date(current)
      const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0)
      columns.push({
        label: current.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
        startDate: monthStart,
        endDate: monthEnd,
      })
      current.setMonth(current.getMonth() + 1)
    }
  } else {
    // quarter
    const startQ = Math.floor(current.getMonth() / 3)
    current.setMonth(startQ * 3, 1)
    while (current < maxDate) {
      const qStart = new Date(current)
      const qEnd = new Date(current.getFullYear(), current.getMonth() + 3, 0)
      const q = Math.floor(current.getMonth() / 3) + 1
      columns.push({
        label: `Q${q} ${current.getFullYear()}`,
        startDate: qStart,
        endDate: qEnd,
      })
      current.setMonth(current.getMonth() + 3)
    }
  }

  return columns
}

/**
 * Convert a date to a pixel X position within the timeline.
 */
export function dateToX(date: Date, minDate: Date, maxDate: Date, totalWidth: number): number {
  const totalMs = maxDate.getTime() - minDate.getTime()
  if (totalMs <= 0) return 0
  const dateMs = date.getTime() - minDate.getTime()
  return (dateMs / totalMs) * totalWidth
}
