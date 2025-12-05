"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Plus } from "lucide-react"

export interface SourceConfig {
  id: string
  name: string
  logo: string
  count?: number
  connected?: boolean
}

export const defaultSources: SourceConfig[] = [
  {
    id: "confluence",
    name: "Confluence",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Atlassian_Confluence_2017_logo_%28cropped%29.svg/1200px-Atlassian_Confluence_2017_logo_%28cropped%29.svg.png",
    connected: true,
  },
  {
    id: "slack",
    name: "Slack",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
    connected: true,
  },
  {
    id: "drive",
    name: "Google Drive",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
    connected: true,
  },
  {
    id: "notion",
    name: "Notion",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
    connected: true,
  },
  {
    id: "github",
    name: "GitHub",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
    connected: true,
  },
  {
    id: "jira",
    name: "Jira",
    logo: "https://cdn.worldvectorlogo.com/logos/jira-1.svg",
    connected: true,
  },
  {
    id: "gmail",
    name: "Gmail",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Gmail_icon_%282020%29.svg/1200px-Gmail_icon_%282020%29.svg.png",
    connected: true,
  },
  {
    id: "calendar",
    name: "Calendar",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Google_Calendar_icon_%282020%29.svg/2048px-Google_Calendar_icon_%282020%29.svg.png",
    connected: true,
  },
]

interface SourceIconProps {
  source: SourceConfig
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
  showConnectionStatus?: boolean
  onClick?: () => void
  className?: string
}

export function SourceIcon({
  source,
  size = "md",
  showLabel = true,
  showConnectionStatus = false,
  onClick,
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
        "flex flex-col items-center gap-1.5 cursor-pointer group",
        className
      )}
      onClick={onClick}
    >
      <div className="relative">
        <div
          className={cn(
            "flex items-center justify-center rounded-xl transition-all bg-muted/50",
            "group-hover:scale-110 group-hover:shadow-md",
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
        </div>
        {showConnectionStatus && source.connected && (
          <div className="absolute -top-0.5 -right-0.5 size-3 bg-green-500 rounded-full border-2 border-white" />
        )}
      </div>
      {showLabel && (
        <span className="text-xs text-muted-foreground truncate max-w-[60px] text-center">
          {source.name}
        </span>
      )}
    </div>
  )
}

interface QuickSourcesProps {
  sources?: SourceConfig[]
  onSourceClick?: (source: SourceConfig) => void
  onAddClick?: () => void
  showAddButton?: boolean
  showLabel?: boolean
  showConnectionStatus?: boolean
  className?: string
}

export function QuickSources({
  sources = defaultSources.slice(0, 8),
  onSourceClick,
  onAddClick,
  showAddButton = true,
  showLabel = true,
  showConnectionStatus = true,
  className,
}: QuickSourcesProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {showLabel && (
        <p className="text-sm text-muted-foreground text-center">Connected sources</p>
      )}
      <div className="flex items-center justify-center gap-4 flex-wrap">
        {sources.map((source) => (
          <SourceIcon
            key={source.id}
            source={source}
            showConnectionStatus={showConnectionStatus}
            onClick={() => onSourceClick?.(source)}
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
