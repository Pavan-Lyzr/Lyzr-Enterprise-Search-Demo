"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Plus, X } from "lucide-react"

export interface SourceConfig {
  id: string
  name: string
  logo: string
  count?: number
  connected?: boolean
}

export const defaultSources: SourceConfig[] = [
  {
    id: "slack",
    name: "Slack",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
    connected: true,
  },
  {
    id: "gmail",
    name: "Gmail",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Gmail_icon_%282020%29.svg/1200px-Gmail_icon_%282020%29.svg.png",
    connected: true,
  },
  {
    id: "github",
    name: "GitHub",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
    connected: true,
  },
  {
    id: "calendar",
    name: "GCal",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Google_Calendar_icon_%282020%29.svg/2048px-Google_Calendar_icon_%282020%29.svg.png",
    connected: true,
  },
  {
    id: "linear",
    name: "Linear",
    logo: "https://linear.app/favicon.ico",
    connected: true,
  },
  {
    id: "notion",
    name: "Notion",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
    connected: true,
  },
]

interface SourceIconProps {
  source: SourceConfig
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
  onClick?: () => void
  onExclude?: () => void
  onInclude?: () => void
  isExcluded?: boolean
  className?: string
}

export function SourceIcon({
  source,
  size = "md",
  showLabel = true,
  onClick,
  onExclude,
  onInclude,
  isExcluded = false,
  className,
}: SourceIconProps) {
  const sizeClasses = {
    sm: "size-8",
    md: "size-12",
    lg: "size-16",
  }
  const iconSizes = {
    sm: 16,
    md: 24,
    lg: 32,
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-1.5 cursor-pointer group relative",
        isExcluded && "opacity-50",
        className
      )}
      onClick={onClick}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-xl transition-all bg-muted/50 relative",
          "group-hover:scale-110 group-hover:shadow-md",
          isExcluded && "opacity-60",
          sizeClasses[size]
        )}
      >
        <img 
          src={source.logo} 
          alt={source.name}
          width={iconSizes[size]}
          height={iconSizes[size]}
          className="object-contain"
        />
        {/* Show cross icon if NOT excluded (to exclude it) */}
        {!isExcluded && onExclude && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onExclude()
            }}
            className={cn(
              "absolute -top-1 -right-1 size-5 rounded-full bg-destructive text-destructive-foreground",
              "flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity",
              "hover:bg-destructive/90 shadow-sm z-10"
            )}
            title={`Exclude ${source.name} from search`}
          >
            <X className="size-3" />
          </button>
        )}
        {/* Show plus icon if excluded (to re-include it) */}
        {isExcluded && onInclude && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onInclude()
            }}
            className={cn(
              "absolute -top-1 -right-1 size-5 rounded-full bg-primary text-primary-foreground",
              "flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity",
              "hover:bg-primary/90 shadow-sm z-10"
            )}
            title={`Include ${source.name} in search`}
          >
            <Plus className="size-3" />
          </button>
        )}
      </div>
      {showLabel && (
        <span className={cn(
          "text-xs truncate max-w-[60px] text-center",
          isExcluded ? "text-muted-foreground line-through" : "text-muted-foreground"
        )}>
          {source.name}
        </span>
      )}
    </div>
  )
}

interface QuickSourcesProps {
  sources?: SourceConfig[]
  excludedSources?: string[]
  onSourceClick?: (source: SourceConfig) => void
  onSourceExclude?: (sourceId: string) => void
  onSourceInclude?: (sourceId: string) => void
  onAddClick?: () => void
  showAddButton?: boolean
  showLabel?: boolean
  className?: string
}

export function QuickSources({
  sources = defaultSources.slice(0, 8),
  excludedSources = [],
  onSourceClick,
  onSourceExclude,
  onSourceInclude,
  onAddClick,
  showAddButton = true,
  showLabel = true,
  className,
}: QuickSourcesProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {showLabel && (
        <p className="text-sm text-muted-foreground text-center flex items-center justify-center gap-2">
          <span className="size-2 bg-green-500 rounded-full" />
Connected Sources        </p>
      )}
      <div className="flex items-center justify-center gap-4 flex-wrap">
        {sources.map((source) => (
          <SourceIcon
            key={source.id}
            source={source}
            onClick={() => onSourceClick?.(source)}
            onExclude={onSourceExclude ? () => onSourceExclude(source.id) : undefined}
            onInclude={onSourceInclude ? () => onSourceInclude(source.id) : undefined}
            isExcluded={excludedSources.includes(source.id)}
          />
        ))}
        {showAddButton && (
          <div
            className="flex flex-col items-center gap-1.5 cursor-pointer group"
            onClick={onAddClick}
          >
            <div
              className={cn(
                "size-12 flex items-center justify-center rounded-xl transition-all",
                "bg-muted/50 border-2 border-dashed border-muted-foreground/30",
                "group-hover:scale-110 group-hover:border-primary group-hover:bg-primary/5"
              )}
            >
              <Plus className="size-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <span className="text-xs text-muted-foreground truncate max-w-[60px] text-center">
              Add more
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
