"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Task } from "@/lib/types"

interface OverdueTableProps {
  tasks: Task[]
}

function getDaysOverdue(dueDate: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = new Date(dueDate)
  due.setHours(0, 0, 0, 0)
  return Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function OverdueTable({ tasks }: OverdueTableProps) {
  if (tasks.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
        No overdue tasks — great work!
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Task Name</TableHead>
          <TableHead>Project</TableHead>
          <TableHead>Assignee</TableHead>
          <TableHead>Due Date</TableHead>
          <TableHead className="text-right">Days Overdue</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => (
          <TableRow key={task.task_id}>
            <TableCell className="font-medium">{task.task_name}</TableCell>
            <TableCell>
              <Badge variant="outline">{task.project}</Badge>
            </TableCell>
            <TableCell>{task.assignee || "Unassigned"}</TableCell>
            <TableCell>{formatDate(task.due_date)}</TableCell>
            <TableCell className="text-right font-semibold" style={{ color: "#E85D04" }}>
              {getDaysOverdue(task.due_date)}d
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
