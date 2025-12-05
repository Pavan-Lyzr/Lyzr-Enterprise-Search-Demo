"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import {
  BookOpen,
  MessageSquare,
  Cloud,
  FileText,
  Database,
  Mail,
  HelpCircle,
  Filter,
} from "lucide-react"

export interface SourceFilter {
  id: string
  name: string
  icon: React.ReactNode
  count: number
  checked?: boolean
}

const defaultSourceFilters: SourceFilter[] = [
  { id: "all", name: "All", icon: <Filter className="size-4" />, count: 24000, checked: true },
  { id: "confluence", name: "Confluence", icon: <BookOpen className="size-4 text-blue-600" />, count: 323 },
  { id: "slack", name: "Slack", icon: <MessageSquare className="size-4 text-purple-600" />, count: 53 },
  { id: "dropbox", name: "Dropbox", icon: <Cloud className="size-4 text-blue-500" />, count: 9 },
  { id: "github", name: "GitHub", icon: <Database className="size-4 text-gray-700" />, count: 51 },
  { id: "notion", name: "Notion", icon: <FileText className="size-4 text-gray-800" />, count: 235 },
  { id: "stackoverflow", name: "Stack Overflow", icon: <HelpCircle className="size-4 text-orange-500" />, count: 900 },
]

interface SourceFiltersSidebarProps {
  sources?: SourceFilter[]
  selectedSources?: string[]
  onSourcesChange?: (sources: string[]) => void
  totalResults?: number
  className?: string
}

export function SourceFiltersSidebar({
  sources = defaultSourceFilters,
  selectedSources = ["all"],
  onSourcesChange,
  totalResults,
  className,
}: SourceFiltersSidebarProps) {
  const handleSourceToggle = (sourceId: string) => {
    if (sourceId === "all") {
      onSourcesChange?.(["all"])
      return
    }

    let newSelected = selectedSources.filter((s) => s !== "all")

    if (selectedSources.includes(sourceId)) {
      newSelected = newSelected.filter((s) => s !== sourceId)
    } else {
      newSelected = [...newSelected, sourceId]
    }

    if (newSelected.length === 0) {
      newSelected = ["all"]
    }

    onSourcesChange?.(newSelected)
  }

  const formatCount = (count: number): string => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k`
    }
    return count.toString()
  }

  return (
    <div className={cn("", className)}>
      <div className="mb-4">
        <p className="text-sm text-muted-foreground">
          Found{" "}
          <span className="font-medium text-foreground">
            {formatCount(totalResults || sources[0]?.count || 0)}
          </span>{" "}
          results
        </p>
      </div>

      <div className="space-y-1">
        {sources.map((source) => {
          const isSelected =
            source.id === "all"
              ? selectedSources.includes("all")
              : selectedSources.includes(source.id)

          return (
            <button
              key={source.id}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left",
                isSelected
                  ? "bg-primary/10 text-primary"
                  : "hover:bg-muted text-foreground"
              )}
              onClick={() => handleSourceToggle(source.id)}
            >
              <div className="shrink-0">{source.icon}</div>
              <span className="flex-1 text-sm font-medium truncate">{source.name}</span>
              <Badge
                variant={isSelected ? "default" : "secondary"}
                className={cn(
                  "text-xs shrink-0",
                  isSelected && "bg-primary text-primary-foreground"
                )}
              >
                {formatCount(source.count)}
              </Badge>
            </button>
          )
        })}
      </div>
    </div>
  )
}
