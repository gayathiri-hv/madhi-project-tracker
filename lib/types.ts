export type ProjectType = "ICDS" | "SMC"
export type TaskStatus = "To Do" | "In Progress" | "Done" | "Blocked"
export type Priority = "High" | "Medium" | "Low"

export interface Task {
  task_id: string
  project: ProjectType
  task_name: string
  parent_task_id: string | null
  status: TaskStatus
  priority: Priority | null
  assignee: string | null
  start_date: string | null
  due_date: string
  depends_on: string[]
  completion_pct: number
  notes: string | null
}

export interface TeamMember {
  name: string
  role: string
}

export interface ProjectData {
  tasks: Task[]
  team: TeamMember[]
  uploadedAt: string | null
}

export type ProjectFilter = "All" | ProjectType
