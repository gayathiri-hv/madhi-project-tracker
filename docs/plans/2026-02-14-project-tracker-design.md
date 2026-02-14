# Madhi Foundation — Education Project Tracker Dashboard

## Overview

A visualization dashboard for tracking two education projects (ICDS and SMC Parent App Chatbot) managed by the same project manager. The tool imports task data from Excel files and renders Gantt charts, Kanban boards, and progress dashboards.

**Users:** Internal team of 2-5 people (no external access)
**Data source:** Excel files (.xlsx) on SharePoint/OneDrive, uploaded manually via drag-and-drop
**Future upgrade:** Replace manual upload with Microsoft Graph API for auto-sync from SharePoint

---

## Excel Sheet Structure

### Sheet: `Tasks`

| Column | Type | Required | Example |
|--------|------|----------|---------|
| `task_id` | String | Yes | `ICDS-001` |
| `project` | Enum | Yes | `ICDS` or `SMC` |
| `task_name` | String | Yes | `Finalize ECCE curriculum` |
| `parent_task_id` | String | No | `ICDS-001` (for subtasks) |
| `status` | Enum | Yes | `To Do` / `In Progress` / `Done` / `Blocked` |
| `priority` | Enum | No | `High` / `Medium` / `Low` |
| `assignee` | String | No | `Priya` |
| `start_date` | Date | No | `2026-02-15` |
| `due_date` | Date | Yes | `2026-03-15` |
| `depends_on` | String | No | `ICDS-003, ICDS-005` (comma-separated) |
| `completion_%` | Number | No | `40` (0-100) |
| `notes` | String | No | Free text |

### Sheet: `Team` (optional)

| Column | Type | Example |
|--------|------|---------|
| `name` | String | `Priya` |
| `role` | String | `Project Lead` |

---

## Color Theme (Madhi Foundation Brand)

| Element | Color | Hex |
|---------|-------|-----|
| Sidebar / dark backgrounds | Dark Navy | `#030213` |
| Primary buttons / active states | Yellow | `#FDB913` |
| Overdue / alert accents | Orange | `#E85D04` |
| Gantt bars / chart fills | Yellow + Navy | `#FDB913` / `#030213` |
| Card backgrounds | Light Gray | `#F0F0F0` |
| Primary text | Navy | `#030213` |
| Secondary text | Gray | `#4D4D4D` |
| Priority: High | Yellow | `#FDB913` |
| Priority: Medium | Olive | `#8C8B4B` |
| Priority: Low | Gray | `#8A8A8A` |

---

## Pages (5)

### 1. Dashboard (Landing Page)

**Top bar:** Project toggle (ICDS / SMC / All) + last upload timestamp + upload button

**Stat cards row (4):**
- Total Tasks — count with breakdown by project
- Completion % — progress bar with percentage
- Overdue Tasks — count in orange, lists top 3
- Upcoming This Week — tasks due in next 7 days

**Bottom grid (2 columns):**
- Left: Team Workload — horizontal bar chart, task count per assignee colored by status
- Right: Project Progress — two progress rings (ICDS + SMC) showing overall completion %

**Below grid:**
- Overdue Tasks Table — sorted by most overdue, showing task name, assignee, due date, days overdue

### 2. Gantt Chart

**Controls:** Project filter, date range selector, zoom (week/month/quarter)

**Chart:**
- Horizontal bars spanning start_date to due_date
- Navy fill, yellow for completed portion based on completion_%
- Subtasks indented under parent tasks
- Dependency arrows connecting depends_on tasks
- Today line (vertical dashed)
- Overdue tasks highlighted with orange border

**Left panel:** Task list with name + assignee as row labels

### 3. Kanban Board (Read-Only)

**Four columns:** To Do | In Progress | Done | Blocked

**Card contents:**
- Task name (bold)
- Project badge (ICDS/SMC)
- Assignee name
- Due date (orange if overdue)
- Priority dot (yellow/olive/gray)
- Subtask progress bar if applicable

**Filters:** Project toggle, assignee dropdown, priority filter

Note: Cards are NOT draggable. Status changes happen in Excel. Kanban is purely visualization.

### 4. Task List

**Full table view** with all columns from the Excel sheet.

**Features:**
- Sort by any column
- Search by task name or ID
- Filter by project, status, assignee, priority
- Click row to expand: subtasks, notes, dependency chain

### 5. Upload / Data

**Drag-and-drop zone** for .xlsx/.xls files

**On upload:**
1. Parse client-side with `xlsx` (SheetJS)
2. Validate required columns, flag missing data
3. Show summary: "52 tasks loaded (ICDS: 30, SMC: 22), 3 warnings"
4. Store in React context + localStorage

**Features:**
- Last uploaded timestamp (always visible)
- Clear data button
- Download sample Excel template

---

## Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | Next.js (App Router) | Familiar, fast to build |
| UI | ShadCN/ui + Tailwind CSS | Consistent components |
| Gantt | `gantt-task-react` or custom SVG | Lightweight rendering |
| Kanban | CSS grid (read-only) | No drag library needed |
| Charts | Recharts | Familiar from PnC dashboard |
| Excel parsing | `xlsx` (SheetJS) | Client-side, no server |
| Storage | localStorage | Persist between refreshes |
| Deploy | Vercel (free tier) | One-click deploy |

---

## Future Upgrade Path

Replace Upload page with Microsoft Graph API connection:
- Azure AD app registration for SharePoint access
- Auto-sync from Excel files on OneDrive/SharePoint
- Rest of the app stays identical — only data source changes

---

## Decisions Log

- **Approach:** Static site with manual Excel import (MVP), upgrade to Graph API later
- **Users:** Internal team only (2-5 people), no auth needed for MVP
- **Projects:** ICDS and SMC are independent but share one manager — unified dashboard with project filter
- **Kanban:** Read-only visualization (no drag-and-drop), status managed in Excel
- **Attachments:** Stay in SharePoint, not uploaded to dashboard
- **Storage:** localStorage for MVP, no backend database
