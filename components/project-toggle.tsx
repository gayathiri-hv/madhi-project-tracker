"use client"

import { useData } from "@/lib/data-context"
import { ProjectFilter } from "@/lib/types"

const filters: ProjectFilter[] = ["All", "ICDS", "SMC"]

export function ProjectToggle() {
  const { projectFilter, setProjectFilter } = useData()

  return (
    <div className="inline-flex rounded-md overflow-hidden border border-border">
      {filters.map((filter) => {
        const isActive = projectFilter === filter
        return (
          <button
            key={filter}
            onClick={() => setProjectFilter(filter)}
            className={`px-4 py-1.5 text-sm transition-colors ${
              isActive
                ? "bg-madhi-yellow text-madhi-navy font-semibold"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {filter}
          </button>
        )
      })}
    </div>
  )
}
