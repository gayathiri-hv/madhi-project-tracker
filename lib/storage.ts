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
