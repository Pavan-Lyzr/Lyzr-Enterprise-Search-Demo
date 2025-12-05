"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Filter } from "lucide-react"

export interface SourceFilter {
  id: string
  name: string
  logo?: string
  count: number
  checked?: boolean
}

const sourceLogos: Record<string, string> = {
  confluence: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Atlassian_Confluence_2017_logo_%28cropped%29.svg/1200px-Atlassian_Confluence_2017_logo_%28cropped%29.svg.png",
  slack: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
  drive: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
  notion: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
  github: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
  jira: "https://cdn.worldvectorlogo.com/logos/jira-1.svg",
  gmail: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Gmail_icon_%282020%29.svg/1200px-Gmail_icon_%282020%29.svg.png",
}

const defaultSourceFilters: SourceFilter[] = [
  { id: "all", name: "All Sources", count: 24000, checked: true },
  { id: "confluence", name: "Confluence", logo: sourceLogos.confluence, count: 323 },
  { id: "slack", name: "Slack", logo: sourceLogos.slack, count: 156 },
  { id: "drive", name: "Google Drive", logo: sourceLogos.drive, count: 89 },
  { id: "notion", name: "Notion", logo: sourceLogos.notion, count: 235 },
  { id: "github", name: "GitHub", logo: sourceLogos.github, count: 51 },
  { id: "jira", name: "Jira", logo: sourceLogos.jira, count: 78 },
  { id: "gmail", name: "Gmail", logo: sourceLogos.gmail, count: 42 },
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
        <h3 className="text-sm font-medium text-foreground mb-1">Filter by Source</h3>
        <p className="text-xs text-muted-foreground">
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
              <div className="shrink-0 size-5 flex items-center justify-center">
                {source.logo ? (
                  <img 
                    src={source.logo} 
                    alt={source.name}
                    className="size-4 object-contain"
                  />
                ) : (
                  <Filter className="size-4" />
                )}
              </div>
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
