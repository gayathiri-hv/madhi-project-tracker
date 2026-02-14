import * as XLSX from "xlsx"
import { Task, TeamMember, ProjectType, TaskStatus, Priority } from "./types"

interface ParseResult {
  tasks: Task[]
  team: TeamMember[]
  warnings: string[]
}

const VALID_STATUSES: TaskStatus[] = ["To Do", "In Progress", "Done", "Blocked"]
const VALID_PRIORITIES: Priority[] = ["High", "Medium", "Low"]
const VALID_PROJECTS: ProjectType[] = ["ICDS", "SMC"]

function excelDateToISO(value: unknown): string | null {
  if (value == null || value === "") return null
  if (value instanceof Date) {
    return value.toISOString().split("T")[0]
  }
  if (typeof value === "number") {
    // Excel serial date number
    const date = XLSX.SSF.parse_date_code(value)
    if (date) {
      const y = String(date.y).padStart(4, "0")
      const m = String(date.m).padStart(2, "0")
      const d = String(date.d).padStart(2, "0")
      return `${y}-${m}-${d}`
    }
    return null
  }
  if (typeof value === "string" && value.trim()) {
    return value.trim()
  }
  return null
}

function parseDependsOn(value: unknown): string[] {
  if (value == null || value === "") return []
  const str = String(value).trim()
  if (!str) return []
  return str.split(",").map((s) => s.trim()).filter(Boolean)
}

function parseCompletionPct(value: unknown): number {
  if (value == null || value === "") return 0
  const num = Number(value)
  if (isNaN(num)) return 0
  // Handle decimal fractions (e.g., 0.75 → 75)
  if (num > 0 && num <= 1) return Math.round(num * 100)
  return Math.max(0, Math.min(100, Math.round(num)))
}

export function parseExcel(buffer: ArrayBuffer): ParseResult {
  const warnings: string[] = []
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true })

  // Parse Tasks sheet (required)
  const tasksSheet = workbook.Sheets["Tasks"]
  if (!tasksSheet) {
    warnings.push("Missing required 'Tasks' sheet. No tasks loaded.")
    return { tasks: [], team: [], warnings }
  }

  const rawTasks = XLSX.utils.sheet_to_json<Record<string, unknown>>(tasksSheet)
  const tasks: Task[] = []

  for (let i = 0; i < rawTasks.length; i++) {
    const row = rawTasks[i]
    const rowNum = i + 2 // 1-indexed, +1 for header

    const taskId = row["task_id"]
    if (taskId == null || String(taskId).trim() === "") {
      warnings.push(`Row ${rowNum}: missing task_id — skipped`)
      continue
    }

    const status = row["status"]
    if (status == null || String(status).trim() === "") {
      warnings.push(`Row ${rowNum}: missing status — skipped`)
      continue
    }

    const dueDate = excelDateToISO(row["due_date"])
    if (!dueDate) {
      warnings.push(`Row ${rowNum}: missing due_date — skipped`)
      continue
    }

    const statusStr = String(status).trim() as TaskStatus
    if (!VALID_STATUSES.includes(statusStr)) {
      warnings.push(`Row ${rowNum}: invalid status "${statusStr}" — skipped`)
      continue
    }

    const project = row["project"] ? String(row["project"]).trim() : ""
    if (project && !VALID_PROJECTS.includes(project as ProjectType)) {
      warnings.push(`Row ${rowNum}: invalid project "${project}" — defaulting to ICDS`)
    }

    const priority = row["priority"] ? String(row["priority"]).trim() : null
    if (priority && !VALID_PRIORITIES.includes(priority as Priority)) {
      warnings.push(`Row ${rowNum}: invalid priority "${priority}" — set to null`)
    }

    tasks.push({
      task_id: String(taskId).trim(),
      project: (VALID_PROJECTS.includes(project as ProjectType) ? project : "ICDS") as ProjectType,
      task_name: row["task_name"] ? String(row["task_name"]).trim() : "",
      parent_task_id: row["parent_task_id"] ? String(row["parent_task_id"]).trim() : null,
      status: statusStr,
      priority: priority && VALID_PRIORITIES.includes(priority as Priority) ? (priority as Priority) : null,
      assignee: row["assignee"] ? String(row["assignee"]).trim() : null,
      start_date: excelDateToISO(row["start_date"]),
      due_date: dueDate,
      depends_on: parseDependsOn(row["depends_on"]),
      completion_pct: parseCompletionPct(row["completion_%"]),
      notes: row["notes"] ? String(row["notes"]).trim() : null,
    })
  }

  // Parse Team sheet (optional)
  const team: TeamMember[] = []
  const teamSheet = workbook.Sheets["Team"]
  if (teamSheet) {
    const rawTeam = XLSX.utils.sheet_to_json<Record<string, unknown>>(teamSheet)
    for (let i = 0; i < rawTeam.length; i++) {
      const row = rawTeam[i]
      const name = row["name"] ? String(row["name"]).trim() : ""
      const role = row["role"] ? String(row["role"]).trim() : ""
      if (name) {
        team.push({ name, role })
      } else {
        warnings.push(`Team row ${i + 2}: missing name — skipped`)
      }
    }
  }

  return { tasks, team, warnings }
}
