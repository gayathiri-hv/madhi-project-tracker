"use client"

import { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from "react"
import { ProjectData, ProjectFilter, Task } from "./types"
import { saveData, loadData, clearData as clearStorage } from "./storage"
import { parseExcel } from "./excel-parser"

interface UploadResult {
  taskCount: number
  warnings: string[]
}

interface DataContextValue {
  data: ProjectData | null
  projectFilter: ProjectFilter
  setProjectFilter: (filter: ProjectFilter) => void
  filteredTasks: Task[]
  uploadFile: (buffer: ArrayBuffer) => UploadResult
  loadSampleData: (sampleData: ProjectData) => void
  clearData: () => void
}

const DataContext = createContext<DataContextValue | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ProjectData | null>(null)
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>("All")

  // Load data from localStorage on mount
  useEffect(() => {
    const stored = loadData()
    if (stored) setData(stored)
  }, [])

  const uploadFile = useCallback((buffer: ArrayBuffer): UploadResult => {
    const { tasks, team, warnings } = parseExcel(buffer)
    const projectData: ProjectData = {
      tasks,
      team,
      uploadedAt: new Date().toISOString(),
    }
    setData(projectData)
    saveData(projectData)
    return { taskCount: tasks.length, warnings }
  }, [])

  const loadSampleData = useCallback((sample: ProjectData) => {
    const projectData: ProjectData = {
      ...sample,
      uploadedAt: new Date().toISOString(),
    }
    setData(projectData)
    saveData(projectData)
  }, [])

  const clearDataHandler = useCallback(() => {
    setData(null)
    clearStorage()
  }, [])

  const filteredTasks = useMemo(() => {
    if (!data) return []
    if (projectFilter === "All") return data.tasks
    return data.tasks.filter((t) => t.project === projectFilter)
  }, [data, projectFilter])

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      projectFilter,
      setProjectFilter,
      filteredTasks,
      uploadFile,
      loadSampleData,
      clearData: clearDataHandler,
    }),
    [data, projectFilter, filteredTasks, uploadFile, loadSampleData, clearDataHandler]
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error("useData must be used within a DataProvider")
  return ctx
}
