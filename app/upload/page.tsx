"use client"

import { useRef, useState, useCallback } from "react"
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle2, Trash2, Download, Database } from "lucide-react"
import * as XLSX from "xlsx"
import { useData } from "@/lib/data-context"
import { sampleData } from "@/lib/sample-data"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"

interface UploadResultState {
  taskCount: number
  warnings: string[]
  projectBreakdown: Record<string, number>
}

export default function UploadPage() {
  const { data, uploadFile, loadSampleData, clearData } = useData()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [uploadResult, setUploadResult] = useState<UploadResultState | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [showClearDialog, setShowClearDialog] = useState(false)

  const handleFile = useCallback(
    (file: File) => {
      if (
        !file.name.endsWith(".xlsx") &&
        !file.name.endsWith(".xls")
      ) {
        setUploadResult({
          taskCount: 0,
          warnings: ["Invalid file type. Please upload an .xlsx or .xls file."],
          projectBreakdown: {},
        })
        return
      }

      setIsUploading(true)
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const buffer = e.target?.result as ArrayBuffer
          const result = uploadFile(buffer)

          // Compute project breakdown from context data after upload
          // uploadFile updates data synchronously via setState, but we need
          // to compute breakdown from the parsed result directly
          const wb = XLSX.read(buffer, { type: "array" })
          const ws = wb.Sheets[wb.SheetNames[0]]
          const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)
          const breakdown: Record<string, number> = {}
          rows.forEach((row) => {
            const project = String(row["project"] || "Unknown")
            breakdown[project] = (breakdown[project] || 0) + 1
          })

          setUploadResult({
            taskCount: result.taskCount,
            warnings: result.warnings,
            projectBreakdown: breakdown,
          })
        } catch {
          setUploadResult({
            taskCount: 0,
            warnings: ["Failed to parse file. Please check the format matches the template."],
            projectBreakdown: {},
          })
        } finally {
          setIsUploading(false)
        }
      }
      reader.readAsArrayBuffer(file)
    },
    [uploadFile]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
      // Reset input so the same file can be re-selected
      e.target.value = ""
    },
    [handleFile]
  )

  const handleUploadAnother = useCallback(() => {
    setUploadResult(null)
    fileInputRef.current?.click()
  }, [])

  function downloadTemplate() {
    const sampleTasks = [
      {
        task_id: "ICDS-001",
        project: "ICDS",
        task_name: "Sample Task 1",
        parent_task_id: "",
        status: "To Do",
        priority: "High",
        assignee: "Priya",
        start_date: "2026-03-01",
        due_date: "2026-03-15",
        depends_on: "",
        "completion_%": 0,
        notes: "",
      },
      {
        task_id: "ICDS-002",
        project: "ICDS",
        task_name: "Sample Subtask",
        parent_task_id: "ICDS-001",
        status: "In Progress",
        priority: "Medium",
        assignee: "Ravi",
        start_date: "2026-03-01",
        due_date: "2026-03-10",
        depends_on: "ICDS-001",
        "completion_%": 40,
        notes: "Example note",
      },
      {
        task_id: "SMC-001",
        project: "SMC",
        task_name: "Sample SMC Task",
        parent_task_id: "",
        status: "To Do",
        priority: "Low",
        assignee: "Meera",
        start_date: "2026-03-05",
        due_date: "2026-03-20",
        depends_on: "",
        "completion_%": 0,
        notes: "",
      },
    ]
    const sampleTeam = [
      { name: "Priya", role: "Project Lead" },
      { name: "Ravi", role: "Coordinator" },
      { name: "Meera", role: "Field Officer" },
    ]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sampleTasks), "Tasks")
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sampleTeam), "Team")
    XLSX.writeFile(wb, "madhi-project-template.xlsx")
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-madhi-navy">Upload Data</h1>
        <p className="mt-1 text-muted-foreground">
          Import your project data from an Excel file
        </p>
      </div>

      {/* Upload Zone */}
      {!uploadResult ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`relative flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 transition-colors ${
            isDragOver
              ? "border-madhi-yellow bg-madhi-yellow/10"
              : "border-madhi-navy/30 hover:border-madhi-navy/60"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleInputChange}
            className="hidden"
          />
          <Upload
            className={`mb-4 h-12 w-12 ${
              isDragOver ? "text-madhi-yellow" : "text-madhi-navy/50"
            }`}
          />
          <p className="text-lg font-medium text-madhi-navy">
            {isUploading
              ? "Processing..."
              : "Drag & drop your Excel file here"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            or click to browse
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Accepts .xlsx and .xls files
          </p>

          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <span>or</span>
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                loadSampleData(sampleData)
                setUploadResult({
                  taskCount: sampleData.tasks.length,
                  warnings: [],
                  projectBreakdown: {
                    ICDS: sampleData.tasks.filter((t) => t.project === "ICDS").length,
                    SMC: sampleData.tasks.filter((t) => t.project === "SMC").length,
                  },
                })
              }}
            >
              <Database className="mr-1.5 h-3.5 w-3.5" />
              Load Sample Data
            </Button>
          </div>
        </div>
      ) : (
        /* Upload Result */
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-madhi-navy">
              {uploadResult.taskCount > 0 ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  Upload Successful
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-madhi-orange" />
                  Upload Failed
                </>
              )}
            </CardTitle>
            {uploadResult.taskCount > 0 && (
              <CardDescription>
                {uploadResult.taskCount} tasks loaded
                {Object.keys(uploadResult.projectBreakdown).length > 0 && (
                  <>
                    {" ("}
                    {Object.entries(uploadResult.projectBreakdown)
                      .map(([project, count]) => `${project}: ${count}`)
                      .join(", ")}
                    {")"}
                  </>
                )}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {uploadResult.taskCount > 0 && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(uploadResult.projectBreakdown).map(
                  ([project, count]) => (
                    <Badge key={project} variant="secondary">
                      <FileSpreadsheet className="mr-1 h-3 w-3" />
                      {project}: {count} tasks
                    </Badge>
                  )
                )}
              </div>
            )}

            {uploadResult.warnings.length > 0 && (
              <div className="rounded-md bg-madhi-orange/10 p-3">
                <p className="mb-1 text-sm font-medium text-madhi-orange">
                  Warnings ({uploadResult.warnings.length})
                </p>
                <ul className="space-y-1">
                  {uploadResult.warnings.map((w, i) => (
                    <li key={i} className="text-sm text-madhi-orange">
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button onClick={handleUploadAnother} className="bg-madhi-navy text-white hover:bg-madhi-navy/90">
              Upload Another
            </Button>
          </CardContent>
        </Card>
      )}

      <Separator />

      {/* Data Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-madhi-navy">Data Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {data?.uploadedAt && (
            <p className="text-sm text-muted-foreground">
              Last uploaded:{" "}
              <span className="font-medium text-foreground">
                {formatDate(data.uploadedAt)}
              </span>
            </p>
          )}
          {!data && (
            <p className="text-sm text-muted-foreground">
              No data uploaded yet.
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={downloadTemplate}
            >
              <Download className="mr-2 h-4 w-4" />
              Download Template
            </Button>

            <Button
              variant="outline"
              className="text-destructive border-destructive/30 hover:bg-destructive/10"
              disabled={!data}
              onClick={() => setShowClearDialog(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Clear Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Clear Confirmation Dialog */}
      <Dialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear All Data?</DialogTitle>
            <DialogDescription>
              This will remove all uploaded tasks and team data. This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                clearData()
                setUploadResult(null)
                setShowClearDialog(false)
              }}
            >
              Clear Data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
