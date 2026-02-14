# Madhi Project Tracker — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build an Excel-powered project management dashboard for Madhi Foundation's ICDS and SMC education projects with Gantt, Kanban, and progress views.

**Architecture:** Next.js App Router with client-side Excel parsing (SheetJS). Data stored in React context + localStorage. No backend — purely a visualization layer over Excel data. Sidebar layout with 5 pages: Dashboard, Gantt, Kanban, Task List, Upload.

**Tech Stack:** Next.js 15 (App Router), React 19, ShadCN/ui, Tailwind CSS, Recharts, SheetJS (xlsx), gantt-task-react

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`
- Create: `app/layout.tsx`, `app/page.tsx`
- Create: `lib/types.ts`

**Step 1: Initialize Next.js project**

Run:
```bash
cd "/Users/gayathirimohanram/Documents/Claude projects/madhi-project-tracker"
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --use-npm
```

Expected: Project scaffolded with Next.js + Tailwind

**Step 2: Install dependencies**

Run:
```bash
cd "/Users/gayathirimohanram/Documents/Claude projects/madhi-project-tracker"
npm install xlsx recharts gantt-task-react lucide-react
npx shadcn@latest init
```

When shadcn init asks:
- Style: Default
- Base color: Slate
- CSS variables: Yes

**Step 3: Install ShadCN components**

Run:
```bash
npx shadcn@latest add button card badge input select tabs table dropdown-menu dialog progress separator tooltip
```

**Step 4: Define TypeScript types**

Create `lib/types.ts`:
```typescript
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
  start_date: string | null // ISO date string
  due_date: string
  depends_on: string[] // array of task_ids
  completion_pct: number // 0-100
  notes: string | null
}

export interface TeamMember {
  name: string
  role: string
}

export interface ProjectData {
  tasks: Task[]
  team: TeamMember[]
  uploadedAt: string | null // ISO timestamp
}

export type ProjectFilter = "All" | ProjectType
```

**Step 5: Verify dev server starts**

Run:
```bash
cd "/Users/gayathirimohanram/Documents/Claude projects/madhi-project-tracker"
npm run dev
```

Expected: Server starts on localhost:3000

**Step 6: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js project with dependencies and types"
```

---

### Task 2: Madhi Brand Theme + Global CSS

**Files:**
- Modify: `app/globals.css`
- Modify: `tailwind.config.ts` (if needed for custom colors)

**Step 1: Configure Madhi brand colors in CSS variables**

Update `app/globals.css` to define the Madhi color palette as CSS custom properties in `:root`:

```css
/* Madhi Foundation Brand Colors */
--madhi-navy: #030213;
--madhi-yellow: #FDB913;
--madhi-orange: #E85D04;
--madhi-olive: #8C8B4B;
--madhi-gray-light: #F0F0F0;
--madhi-gray-text: #4D4D4D;
--madhi-gray-muted: #8A8A8A;
```

Map ShadCN CSS variables to Madhi colors:
- `--primary`: Madhi Navy `#030213`
- `--primary-foreground`: White
- `--accent`: Madhi Yellow `#FDB913`
- `--destructive`: Madhi Orange `#E85D04`
- `--card`: `#F0F0F0`
- `--sidebar-background`: `#030213`
- `--sidebar-foreground`: White

**Step 2: Verify theme renders**

Run dev server, check that the default page shows navy/yellow themed elements.

**Step 3: Commit**

```bash
git add app/globals.css tailwind.config.ts
git commit -m "feat: apply Madhi Foundation brand colors to theme"
```

---

### Task 3: Data Context + Excel Parser

**Files:**
- Create: `lib/data-context.tsx`
- Create: `lib/excel-parser.ts`
- Create: `lib/storage.ts`

**Step 1: Create localStorage helper**

Create `lib/storage.ts`:
```typescript
import { ProjectData } from "./types"

const STORAGE_KEY = "madhi-project-data"

export function saveData(data: ProjectData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function loadData(): ProjectData | null {
  if (typeof window === "undefined") return null
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  return JSON.parse(raw) as ProjectData
}

export function clearData(): void {
  localStorage.removeItem(STORAGE_KEY)
}
```

**Step 2: Create Excel parser**

Create `lib/excel-parser.ts`:
```typescript
import * as XLSX from "xlsx"
import { Task, TeamMember, ProjectType, TaskStatus, Priority } from "./types"

interface ParseResult {
  tasks: Task[]
  team: TeamMember[]
  warnings: string[]
}

export function parseExcelFile(buffer: ArrayBuffer): ParseResult {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true })
  const warnings: string[] = []

  // Parse Tasks sheet
  const tasksSheet = workbook.Sheets["Tasks"]
  if (!tasksSheet) throw new Error("Sheet 'Tasks' not found in workbook")
  const rawTasks = XLSX.utils.sheet_to_json<Record<string, unknown>>(tasksSheet)

  const tasks: Task[] = rawTasks.map((row, i) => {
    const rowNum = i + 2 // 1-indexed + header row
    if (!row["task_id"]) warnings.push(`Row ${rowNum}: missing task_id`)
    if (!row["status"]) warnings.push(`Row ${rowNum}: missing status`)
    if (!row["due_date"]) warnings.push(`Row ${rowNum}: missing due_date`)

    const dependsOnRaw = row["depends_on"] as string | undefined
    const dependsOn = dependsOnRaw
      ? dependsOnRaw.split(",").map((s) => s.trim()).filter(Boolean)
      : []

    return {
      task_id: String(row["task_id"] || `UNKNOWN-${rowNum}`),
      project: (row["project"] as ProjectType) || "ICDS",
      task_name: String(row["task_name"] || "Untitled"),
      parent_task_id: row["parent_task_id"] ? String(row["parent_task_id"]) : null,
      status: (row["status"] as TaskStatus) || "To Do",
      priority: (row["priority"] as Priority) || null,
      assignee: row["assignee"] ? String(row["assignee"]) : null,
      start_date: row["start_date"] ? formatDate(row["start_date"]) : null,
      due_date: row["due_date"] ? formatDate(row["due_date"]) : new Date().toISOString().split("T")[0],
      depends_on: dependsOn,
      completion_pct: Number(row["completion_%"]) || 0,
      notes: row["notes"] ? String(row["notes"]) : null,
    }
  })

  // Parse Team sheet (optional)
  let team: TeamMember[] = []
  const teamSheet = workbook.Sheets["Team"]
  if (teamSheet) {
    const rawTeam = XLSX.utils.sheet_to_json<Record<string, unknown>>(teamSheet)
    team = rawTeam.map((row) => ({
      name: String(row["name"] || "Unknown"),
      role: String(row["role"] || ""),
    }))
  }

  return { tasks, team, warnings }
}

function formatDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().split("T")[0]
  return String(value)
}
```

**Step 3: Create React context provider**

Create `lib/data-context.tsx`:
```typescript
"use client"

import { createContext, useContext, useState, useEffect, ReactNode } from "react"
import { ProjectData, Task, ProjectFilter } from "./types"
import { loadData, saveData, clearData as clearStorage } from "./storage"
import { parseExcelFile } from "./excel-parser"

interface DataContextType {
  data: ProjectData | null
  projectFilter: ProjectFilter
  setProjectFilter: (f: ProjectFilter) => void
  filteredTasks: Task[]
  uploadFile: (buffer: ArrayBuffer) => { taskCount: number; warnings: string[] }
  clearData: () => void
}

const DataContext = createContext<DataContextType | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ProjectData | null>(null)
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>("All")

  useEffect(() => {
    const saved = loadData()
    if (saved) setData(saved)
  }, [])

  const filteredTasks = data
    ? projectFilter === "All"
      ? data.tasks
      : data.tasks.filter((t) => t.project === projectFilter)
    : []

  function uploadFile(buffer: ArrayBuffer) {
    const { tasks, team, warnings } = parseExcelFile(buffer)
    const newData: ProjectData = { tasks, team, uploadedAt: new Date().toISOString() }
    setData(newData)
    saveData(newData)
    return { taskCount: tasks.length, warnings }
  }

  function clearData() {
    setData(null)
    clearStorage()
  }

  return (
    <DataContext.Provider value={{ data, projectFilter, setProjectFilter, filteredTasks, uploadFile, clearData }}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error("useData must be used within DataProvider")
  return ctx
}
```

**Step 4: Wrap app layout with DataProvider**

Modify `app/layout.tsx` to wrap children with `<DataProvider>`.

**Step 5: Commit**

```bash
git add lib/types.ts lib/storage.ts lib/excel-parser.ts lib/data-context.tsx app/layout.tsx
git commit -m "feat: add data context, Excel parser, and localStorage persistence"
```

---

### Task 4: Sidebar Layout + Navigation

**Files:**
- Create: `components/sidebar.tsx`
- Create: `components/project-toggle.tsx`
- Create: `components/header.tsx`
- Modify: `app/layout.tsx`

**Step 1: Create sidebar component**

`components/sidebar.tsx` — Navy background (`#030213`), white text, 5 nav links:
- Dashboard (LayoutDashboard icon)
- Gantt Chart (GanttChart icon)
- Kanban Board (Columns3 icon)
- Task List (ListTodo icon)
- Upload Data (Upload icon)

Active link highlighted with yellow `#FDB913` background. Mobile: overlay sidebar with backdrop at `lg:` breakpoint.

**Step 2: Create project filter toggle**

`components/project-toggle.tsx` — Three buttons: All | ICDS | SMC. Uses `useData().setProjectFilter`. Active button uses yellow `#FDB913`.

**Step 3: Create header component**

`components/header.tsx` — Shows:
- Mobile menu hamburger button (left)
- Project toggle (center)
- Last upload timestamp (right, from `useData().data?.uploadedAt`)

**Step 4: Wire layout**

Update `app/layout.tsx`: Sidebar on left, header + main content on right.

**Step 5: Verify navigation works**

Run dev server. Click through sidebar links. Verify project toggle updates filter.

**Step 6: Commit**

```bash
git add components/ app/layout.tsx
git commit -m "feat: add sidebar navigation, header, and project toggle"
```

---

### Task 5: Upload / Data Page

**Files:**
- Create: `app/upload/page.tsx`
- Create: `public/sample-template.xlsx` (generated programmatically)

**Step 1: Build upload page**

`app/upload/page.tsx`:
- Drag-and-drop zone (dashed border, navy outline, yellow on hover)
- Also supports click-to-browse file picker
- Accepts `.xlsx`, `.xls` files only
- On drop: call `uploadFile(buffer)` from context
- Show validation summary: task count by project, warnings list
- "Clear Data" button (with confirmation)
- "Download Template" button — serves a sample Excel file
- Last uploaded timestamp

**Step 2: Create sample Excel template**

Generate a sample `.xlsx` with the correct column headers and 3-4 example rows using the `xlsx` library. Save to `public/sample-template.xlsx` or generate on-the-fly.

**Step 3: Verify upload flow**

Create a test Excel file manually with 5-10 tasks. Upload it. Check data loads into context.

**Step 4: Commit**

```bash
git add app/upload/ public/
git commit -m "feat: add upload page with drag-drop, validation, and sample template"
```

---

### Task 6: Dashboard Page

**Files:**
- Create: `app/page.tsx` (replace default)
- Create: `components/stat-card.tsx`
- Create: `components/workload-chart.tsx`
- Create: `components/progress-rings.tsx`
- Create: `components/overdue-table.tsx`
- Create: `lib/dashboard-utils.ts`

**Step 1: Create dashboard utility functions**

`lib/dashboard-utils.ts`:
- `getOverdueTasks(tasks)` — tasks where `due_date < today` and status !== "Done"
- `getUpcomingTasks(tasks, days)` — tasks due within N days, not done
- `getCompletionPct(tasks)` — percentage of tasks with status "Done"
- `getWorkloadByAssignee(tasks)` — `{ assignee, toDo, inProgress, done, blocked }[]`

**Step 2: Build stat cards**

`components/stat-card.tsx` — Reusable card: icon, title, value, optional subtitle. Uses `#F0F0F0` card background with navy text.

**Step 3: Build workload chart**

`components/workload-chart.tsx` — Recharts horizontal `BarChart`. Bars stacked by status. Colors: Navy (To Do), Yellow (In Progress), Green (Done), Orange (Blocked).

**Step 4: Build progress rings**

`components/progress-rings.tsx` — Two `RadialBarChart` (Recharts) showing ICDS and SMC completion percentages. Yellow fill on navy background.

**Step 5: Build overdue table**

`components/overdue-table.tsx` — ShadCN Table showing overdue tasks: task name, project badge, assignee, due date, days overdue (in orange).

**Step 6: Assemble dashboard page**

`app/page.tsx`:
- 4 stat cards in a row (`md:grid-cols-4`)
- 2-column grid: workload chart + progress rings
- Overdue table below
- Show "No data — upload an Excel file" empty state if no data

**Step 7: Verify with test data**

Upload the test Excel file. Verify dashboard shows correct numbers.

**Step 8: Commit**

```bash
git add app/page.tsx components/ lib/dashboard-utils.ts
git commit -m "feat: add dashboard with stat cards, workload chart, progress rings, overdue table"
```

---

### Task 7: Task List Page

**Files:**
- Create: `app/tasks/page.tsx`
- Create: `components/task-row-expanded.tsx`

**Step 1: Build task list page**

`app/tasks/page.tsx`:
- ShadCN Table with columns: Task ID, Task Name, Project, Status, Priority, Assignee, Start Date, Due Date, Completion %, Dependencies
- Search input (`w-64`) filtering by task name or ID
- Filter dropdowns: Status, Assignee, Priority (in card header)
- Sort by clicking column headers
- Clickable rows that expand to show: subtasks list, notes, full dependency chain

**Step 2: Build expanded row component**

`components/task-row-expanded.tsx`:
- Shows subtasks (tasks where `parent_task_id` matches)
- Shows notes text
- Shows dependency chain (linked task names)
- Collapsible with smooth animation

**Step 3: Verify filters, sort, search, expand**

Upload test data. Test each filter, sort column, search, and row expansion.

**Step 4: Commit**

```bash
git add app/tasks/ components/task-row-expanded.tsx
git commit -m "feat: add task list page with sort, filter, search, and expandable rows"
```

---

### Task 8: Kanban Board Page

**Files:**
- Create: `app/kanban/page.tsx`
- Create: `components/kanban-card.tsx`

**Step 1: Build Kanban card**

`components/kanban-card.tsx`:
- Task name (bold)
- Project badge: ICDS = navy badge, SMC = yellow badge
- Assignee name
- Due date (orange text if overdue)
- Priority dot: yellow `#FDB913` (High), olive `#8C8B4B` (Medium), gray `#8A8A8A` (Low)
- Subtask progress bar if task has children

**Step 2: Build Kanban board page**

`app/kanban/page.tsx`:
- 4 columns in CSS grid: "To Do" | "In Progress" | "Done" | "Blocked"
- Column headers with task count badge
- Cards are NOT draggable (read-only)
- Filter bar: project toggle, assignee dropdown, priority filter
- Empty column state: "No tasks"
- Responsive: stack columns vertically on mobile

**Step 3: Verify with test data**

Check cards appear in correct columns. Verify filters work. Check overdue highlighting.

**Step 4: Commit**

```bash
git add app/kanban/ components/kanban-card.tsx
git commit -m "feat: add read-only Kanban board with cards and filters"
```

---

### Task 9: Gantt Chart Page

**Files:**
- Create: `app/gantt/page.tsx`
- Create: `lib/gantt-utils.ts`

**Step 1: Create Gantt data transformer**

`lib/gantt-utils.ts` — transforms `Task[]` into the format required by `gantt-task-react`:
- Map tasks to Gantt bars with start/end dates
- Set progress based on `completion_%`
- Create dependency links from `depends_on`
- Group subtasks under parent tasks
- Color: Navy bars, yellow progress fill, orange border for overdue

**Step 2: Build Gantt chart page**

`app/gantt/page.tsx`:
- Filter bar: project toggle, date range (optional)
- Zoom controls: Week / Month / Quarter view
- `<Gantt>` component from `gantt-task-react`
- Today line marker
- Responsive: horizontal scroll on smaller screens
- Empty state if no data

Note: If `gantt-task-react` doesn't fit well, fall back to a custom SVG-based Gantt using `<svg>` elements with Tailwind styling. Evaluate during implementation.

**Step 3: Verify with test data**

Upload data with dependencies and date ranges. Verify bars render, dependencies show arrows, overdue tasks highlighted.

**Step 4: Commit**

```bash
git add app/gantt/ lib/gantt-utils.ts
git commit -m "feat: add Gantt chart page with dependencies and zoom controls"
```

---

### Task 10: Sample Data + Empty States + Polish

**Files:**
- Create: `lib/sample-data.ts`
- Modify: all pages for empty states

**Step 1: Create realistic sample data**

`lib/sample-data.ts` — 15-20 tasks across ICDS and SMC projects with subtasks, dependencies, varied statuses, overdue items. Used for development and as demo data.

**Step 2: Add empty states to all pages**

Each page should show a friendly message when no data is uploaded:
- Icon + "No data yet"
- "Upload an Excel file to get started" link to `/upload`

**Step 3: Add responsive polish**

- Sidebar overlay on mobile with backdrop
- Tables with `overflow-x-auto`
- Kanban columns stack on mobile
- Gantt horizontal scroll

**Step 4: Commit**

```bash
git add lib/sample-data.ts app/ components/
git commit -m "feat: add sample data, empty states, and responsive polish"
```

---

### Task 11: Final Verification + Deploy Prep

**Files:**
- Create: `.gitignore` updates if needed
- Modify: `package.json` (verify scripts)

**Step 1: Full manual test**

1. Start fresh (clear localStorage)
2. See empty states on all pages
3. Go to Upload, download template
4. Fill template with test data, upload it
5. Verify Dashboard: stat cards, charts, overdue table
6. Verify Gantt: bars, dependencies, zoom
7. Verify Kanban: correct columns, filters
8. Verify Task List: sort, search, expand
9. Switch project filter (All/ICDS/SMC) on each page
10. Refresh page — data persists from localStorage

**Step 2: Build check**

Run:
```bash
npm run build
```

Expected: No build errors.

**Step 3: Commit**

```bash
git add -A
git commit -m "chore: final verification and build check"
```

---

## Task Summary

| Task | What | Est. Steps |
|------|------|------------|
| 1 | Project scaffolding + types | 6 |
| 2 | Madhi brand theme | 3 |
| 3 | Data context + Excel parser | 5 |
| 4 | Sidebar + navigation | 6 |
| 5 | Upload page | 4 |
| 6 | Dashboard page | 8 |
| 7 | Task List page | 4 |
| 8 | Kanban Board page | 4 |
| 9 | Gantt Chart page | 4 |
| 10 | Sample data + empty states + polish | 4 |
| 11 | Final verification + deploy | 3 |

**Total: 11 tasks, ~51 steps**
