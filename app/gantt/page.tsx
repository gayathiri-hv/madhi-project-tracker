"use client"

import { useMemo, useState, useRef } from "react"
import Link from "next/link"
import { useData } from "@/lib/data-context"
import {
  tasksToGanttBars,
  computeDateRange,
  generateTimelineColumns,
  dateToX,
  ViewMode,
  GanttBar,
} from "@/lib/gantt-utils"
import { Button } from "@/components/ui/button"
import { Upload } from "lucide-react"

const ROW_HEIGHT = 40
const HEADER_HEIGHT = 48
const TASK_LIST_WIDTH = 280
const BAR_HEIGHT = 22
const BAR_Y_OFFSET = (ROW_HEIGHT - BAR_HEIGHT) / 2

// Brand colors
const NAVY = "#030213"
const YELLOW = "#FDB913"
const ORANGE = "#E85D04"

const VIEW_MODES: { label: string; value: ViewMode }[] = [
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
  { label: "Quarter", value: "quarter" },
]

// Pixels per day for each view mode
const PIXELS_PER_DAY: Record<ViewMode, number> = {
  week: 30,
  month: 12,
  quarter: 4,
}

export default function GanttPage() {
  const { filteredTasks, data } = useData()
  const [viewMode, setViewMode] = useState<ViewMode>("month")
  const scrollRef = useRef<HTMLDivElement>(null)
  const [tooltip, setTooltip] = useState<{
    bar: GanttBar
    x: number
    y: number
  } | null>(null)

  // Transform tasks to Gantt bars
  const bars = useMemo(() => tasksToGanttBars(filteredTasks), [filteredTasks])
  const { minDate, maxDate } = useMemo(() => computeDateRange(bars), [bars])

  // Calculate timeline width based on view mode
  const totalDays = Math.ceil(
    (maxDate.getTime() - minDate.getTime()) / 86400000
  )
  const timelineWidth = Math.max(totalDays * PIXELS_PER_DAY[viewMode], 800)

  // Generate columns
  const columns = useMemo(
    () => generateTimelineColumns(minDate, maxDate, viewMode),
    [minDate, maxDate, viewMode]
  )

  const chartHeight = bars.length * ROW_HEIGHT + HEADER_HEIGHT

  // Build task index map for dependency arrows
  const taskIndexMap = useMemo(() => {
    const map = new Map<string, number>()
    bars.forEach((b, i) => map.set(b.taskId, i))
    return map
  }, [bars])

  // Today line
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayX = dateToX(today, minDate, maxDate, timelineWidth)
  const showTodayLine = today >= minDate && today <= maxDate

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

  if (bars.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Gantt Chart</h1>
        <p className="text-muted-foreground">
          No tasks match the current filter.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Gantt Chart</h1>
        <div className="flex items-center gap-1 rounded-lg border p-1">
          {VIEW_MODES.map((vm) => (
            <Button
              key={vm.value}
              variant={viewMode === vm.value ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode(vm.value)}
              className="text-xs"
              style={
                viewMode === vm.value
                  ? { backgroundColor: YELLOW, color: NAVY, fontWeight: 600 }
                  : {}
              }
            >
              {vm.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Gantt chart container */}
      <div className="rounded-lg border bg-background overflow-hidden relative">
        <div className="flex">
          {/* Task list (fixed left column) */}
          <div
            className="shrink-0 border-r bg-muted/30"
            style={{ width: TASK_LIST_WIDTH }}
          >
            {/* Header */}
            <div
              className="flex items-center border-b px-3 text-xs font-semibold text-muted-foreground"
              style={{ height: HEADER_HEIGHT }}
            >
              <span className="flex-1">Task</span>
              <span className="w-20 text-right">Assignee</span>
            </div>
            {/* Task rows */}
            {bars.map((bar) => (
              <div
                key={bar.taskId}
                className="flex items-center border-b px-3 text-sm hover:bg-muted/40"
                style={{ height: ROW_HEIGHT }}
              >
                <span
                  className="flex-1 truncate"
                  style={{ paddingLeft: bar.depth * 16 }}
                  title={bar.taskName}
                >
                  {bar.depth > 0 && (
                    <span className="mr-1 text-muted-foreground">&#8627;</span>
                  )}
                  {bar.taskName}
                </span>
                <span className="w-20 truncate text-right text-xs text-muted-foreground">
                  {bar.assignee || "—"}
                </span>
              </div>
            ))}
          </div>

          {/* Timeline area (scrollable) */}
          <div className="flex-1 overflow-x-auto" ref={scrollRef}>
            <svg
              width={timelineWidth}
              height={chartHeight}
              className="block"
            >
              {/* Column headers + grid lines */}
              {columns.map((col, i) => {
                const x = dateToX(col.startDate, minDate, maxDate, timelineWidth)
                const nextX =
                  i < columns.length - 1
                    ? dateToX(
                        columns[i + 1].startDate,
                        minDate,
                        maxDate,
                        timelineWidth
                      )
                    : timelineWidth
                const colWidth = nextX - x

                return (
                  <g key={i}>
                    {/* Grid line */}
                    <line
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={chartHeight}
                      stroke="var(--border)"
                      strokeWidth={1}
                    />
                    {/* Column label */}
                    <text
                      x={x + colWidth / 2}
                      y={HEADER_HEIGHT / 2 + 4}
                      textAnchor="middle"
                      fontSize={11}
                      fill="var(--muted-foreground)"
                      fontFamily="var(--font-geist-sans), system-ui, sans-serif"
                    >
                      {col.label}
                    </text>
                  </g>
                )
              })}

              {/* Header bottom border */}
              <line
                x1={0}
                y1={HEADER_HEIGHT}
                x2={timelineWidth}
                y2={HEADER_HEIGHT}
                stroke="var(--border)"
                strokeWidth={1}
              />

              {/* Row backgrounds + borders */}
              {bars.map((_, i) => {
                const y = HEADER_HEIGHT + i * ROW_HEIGHT
                return (
                  <g key={`row-${i}`}>
                    {i % 2 === 1 && (
                      <rect
                        x={0}
                        y={y}
                        width={timelineWidth}
                        height={ROW_HEIGHT}
                        fill="var(--muted)"
                        opacity={0.15}
                      />
                    )}
                    <line
                      x1={0}
                      y1={y + ROW_HEIGHT}
                      x2={timelineWidth}
                      y2={y + ROW_HEIGHT}
                      stroke="var(--border)"
                      strokeWidth={0.5}
                    />
                  </g>
                )
              })}

              {/* Dependency arrows */}
              {bars.map((bar) =>
                bar.dependencies.map((depId) => {
                  const depIndex = taskIndexMap.get(depId)
                  const barIndex = taskIndexMap.get(bar.taskId)
                  if (depIndex === undefined || barIndex === undefined) return null

                  const depBar = bars[depIndex]
                  const fromX = dateToX(
                    depBar.endDate,
                    minDate,
                    maxDate,
                    timelineWidth
                  )
                  const fromY =
                    HEADER_HEIGHT +
                    depIndex * ROW_HEIGHT +
                    ROW_HEIGHT / 2
                  const toX = dateToX(
                    bar.startDate,
                    minDate,
                    maxDate,
                    timelineWidth
                  )
                  const toY =
                    HEADER_HEIGHT +
                    barIndex * ROW_HEIGHT +
                    ROW_HEIGHT / 2

                  // Simple elbow connector
                  const midX = fromX + 10
                  const path = `M ${fromX} ${fromY} L ${midX} ${fromY} L ${midX} ${toY} L ${toX} ${toY}`

                  return (
                    <g key={`dep-${depId}-${bar.taskId}`}>
                      <path
                        d={path}
                        fill="none"
                        stroke="#9ca3af"
                        strokeWidth={1.5}
                        strokeDasharray="4 2"
                        opacity={0.7}
                      />
                      {/* Arrow head */}
                      <polygon
                        points={`${toX},${toY} ${toX - 5},${toY - 3} ${toX - 5},${toY + 3}`}
                        fill="#9ca3af"
                        opacity={0.7}
                      />
                    </g>
                  )
                })
              )}

              {/* Task bars */}
              {bars.map((bar, i) => {
                const barX = dateToX(bar.startDate, minDate, maxDate, timelineWidth)
                const barEndX = dateToX(bar.endDate, minDate, maxDate, timelineWidth)
                const barWidth = Math.max(barEndX - barX, 4)
                const barY = HEADER_HEIGHT + i * ROW_HEIGHT + BAR_Y_OFFSET

                return (
                  <g
                    key={bar.taskId}
                    style={{ cursor: "pointer" }}
                    onMouseEnter={(e) => {
                      const rect = (e.target as SVGElement)
                        .closest("svg")!
                        .getBoundingClientRect()
                      setTooltip({
                        bar,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      })
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  >
                    {/* Background bar */}
                    <rect
                      x={barX}
                      y={barY}
                      width={barWidth}
                      height={BAR_HEIGHT}
                      rx={4}
                      ry={4}
                      fill={bar.status === "Done" ? "#6b7280" : NAVY}
                      opacity={bar.status === "Done" ? 0.5 : 0.85}
                      stroke={bar.isOverdue ? ORANGE : "none"}
                      strokeWidth={bar.isOverdue ? 2 : 0}
                    />
                    {/* Progress fill */}
                    {bar.progress > 0 && (
                      <rect
                        x={barX}
                        y={barY}
                        width={Math.max(barWidth * bar.progress, 2)}
                        height={BAR_HEIGHT}
                        rx={4}
                        ry={4}
                        fill={YELLOW}
                        opacity={0.85}
                      />
                    )}
                    {/* Progress needs clipping for rounded corners */}
                    {bar.progress > 0 && bar.progress < 1 && (
                      <rect
                        x={barX + barWidth * bar.progress - 4}
                        y={barY}
                        width={4}
                        height={BAR_HEIGHT}
                        fill={YELLOW}
                        opacity={0.85}
                      />
                    )}
                    {/* Completion % text on bar if wide enough */}
                    {barWidth > 40 && (
                      <text
                        x={barX + barWidth / 2}
                        y={barY + BAR_HEIGHT / 2 + 4}
                        textAnchor="middle"
                        fontSize={10}
                        fontWeight={600}
                        fill={bar.progress > 0.5 ? NAVY : "#fff"}
                        fontFamily="var(--font-geist-sans), system-ui, sans-serif"
                      >
                        {Math.round(bar.progress * 100)}%
                      </text>
                    )}
                  </g>
                )
              })}

              {/* Today line */}
              {showTodayLine && (
                <g>
                  <line
                    x1={todayX}
                    y1={0}
                    x2={todayX}
                    y2={chartHeight}
                    stroke={ORANGE}
                    strokeWidth={2}
                    strokeDasharray="6 3"
                    opacity={0.8}
                  />
                  <text
                    x={todayX + 4}
                    y={12}
                    fontSize={9}
                    fill={ORANGE}
                    fontWeight={600}
                    fontFamily="var(--font-geist-sans), system-ui, sans-serif"
                  >
                    Today
                  </text>
                </g>
              )}
            </svg>

            {/* Tooltip */}
            {tooltip && (
              <div
                className="pointer-events-none absolute z-50 rounded-lg border bg-popover px-3 py-2 shadow-md"
                style={{
                  left: tooltip.x + 12,
                  top: tooltip.y - 10,
                  maxWidth: 260,
                }}
              >
                <p className="text-sm font-semibold">{tooltip.bar.taskName}</p>
                <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                  <p>
                    {tooltip.bar.startDate.toLocaleDateString()} –{" "}
                    {tooltip.bar.endDate.toLocaleDateString()}
                  </p>
                  <p>
                    Status: {tooltip.bar.status} &middot; Progress:{" "}
                    {Math.round(tooltip.bar.progress * 100)}%
                  </p>
                  {tooltip.bar.assignee && (
                    <p>Assignee: {tooltip.bar.assignee}</p>
                  )}
                  {tooltip.bar.isOverdue && (
                    <p style={{ color: ORANGE }} className="font-medium">
                      Overdue
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <div
            className="h-3 w-6 rounded-sm"
            style={{ backgroundColor: NAVY, opacity: 0.85 }}
          />
          <span>Task bar</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div
            className="h-3 w-6 rounded-sm"
            style={{ backgroundColor: YELLOW, opacity: 0.85 }}
          />
          <span>Progress</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div
            className="h-3 w-6 rounded-sm border-2"
            style={{ borderColor: ORANGE, backgroundColor: NAVY, opacity: 0.85 }}
          />
          <span>Overdue</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div
            className="h-0 w-6"
            style={{
              borderTop: `2px dashed ${ORANGE}`,
            }}
          />
          <span>Today</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div
            className="h-0 w-6"
            style={{
              borderTop: "1.5px dashed #9ca3af",
            }}
          />
          <span>Dependency</span>
        </div>
      </div>
    </div>
  )
}
