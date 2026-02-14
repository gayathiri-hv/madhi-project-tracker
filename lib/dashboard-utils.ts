import { Task } from "./types"

export function getOverdueTasks(tasks: Task[]): Task[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return tasks
    .filter((t) => {
      if (t.status === "Done") return false
      const due = new Date(t.due_date)
      due.setHours(0, 0, 0, 0)
      return due < today
    })
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
}

export function getUpcomingTasks(tasks: Task[], days: number = 7): Task[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const cutoff = new Date(today)
  cutoff.setDate(cutoff.getDate() + days)

  return tasks.filter((t) => {
    if (t.status === "Done") return false
    const due = new Date(t.due_date)
    due.setHours(0, 0, 0, 0)
    return due >= today && due <= cutoff
  })
}

export function getCompletionPct(tasks: Task[]): number {
  if (tasks.length === 0) return 0
  const done = tasks.filter((t) => t.status === "Done").length
  return Math.round((done / tasks.length) * 100)
}

export interface WorkloadEntry {
  assignee: string
  toDo: number
  inProgress: number
  done: number
  blocked: number
}

export function getWorkloadByAssignee(tasks: Task[]): WorkloadEntry[] {
  const map = new Map<string, WorkloadEntry>()

  for (const t of tasks) {
    const name = t.assignee || "Unassigned"
    if (!map.has(name)) {
      map.set(name, { assignee: name, toDo: 0, inProgress: 0, done: 0, blocked: 0 })
    }
    const entry = map.get(name)!
    switch (t.status) {
      case "To Do":
        entry.toDo++
        break
      case "In Progress":
        entry.inProgress++
        break
      case "Done":
        entry.done++
        break
      case "Blocked":
        entry.blocked++
        break
    }
  }

  return Array.from(map.values()).sort((a, b) => a.assignee.localeCompare(b.assignee))
}
