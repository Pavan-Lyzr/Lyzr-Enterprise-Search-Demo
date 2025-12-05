"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import {
  FileText,
  MessageSquare,
  Cloud,
  Database,
  Globe,
  Mail,
  Calendar,
  FolderOpen,
  BookOpen,
  Users,
  Briefcase,
  type LucideIcon,
} from "lucide-react"

export interface SourceConfig {
  id: string
  name: string
  icon: LucideIcon
  color: string
  bgColor: string
  count?: number
}

export const defaultSources: SourceConfig[] = [
  {
    id: "confluence",
    name: "Confluence",
    icon: BookOpen,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
  },
  {
    id: "slack",
    name: "Slack",
    icon: MessageSquare,
    color: "text-purple-600",
    bgColor: "bg-purple-100",
  },
  {
    id: "drive",
    name: "Google Drive",
    icon: Cloud,
    color: "text-yellow-600",
    bgColor: "bg-yellow-100",
  },
  {
    id: "notion",
    name: "Notion",
    icon: FileText,
    color: "text-gray-800",
    bgColor: "bg-gray-100",
  },
  {
    id: "github",
    name: "GitHub",
    icon: Database,
    color: "text-gray-700",
    bgColor: "bg-gray-100",
  },
  {
    id: "jira",
    name: "Jira",
    icon: Briefcase,
    color: "text-blue-500",
    bgColor: "bg-blue-100",
  },
  {
    id: "gmail",
    name: "Gmail",
    icon: Mail,
    color: "text-red-500",
    bgColor: "bg-red-100",
  },
  {
    id: "calendar",
    name: "Calendar",
    icon: Calendar,
    color: "text-green-600",
    bgColor: "bg-green-100",
  },
]

interface SourceIconProps {
  source: SourceConfig
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
  onClick?: () => void
  className?: string
}

export function SourceIcon({
  source,
  size = "md",
  showLabel = true,
  onClick,
  className,
}: SourceIconProps) {
  const Icon = source.icon
  const sizeClasses = {
    sm: "size-8",
    md: "size-12",
    lg: "size-16",
  }
  const iconSizes = {
    sm: "size-4",
    md: "size-6",
    lg: "size-8",
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-1.5 cursor-pointer group",
        className
      )}
      onClick={onClick}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-xl transition-all",
          "group-hover:scale-110 group-hover:shadow-md",
          source.bgColor,
          sizeClasses[size]
        )}
      >
        <Icon className={cn(source.color, iconSizes[size])} />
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
  className?: string
}

export function QuickSources({
  sources = defaultSources.slice(0, 8),
  onSourceClick,
  className,
}: QuickSourcesProps) {
  return (
    <div className={cn("flex items-center justify-center gap-4 flex-wrap", className)}>
      {sources.map((source) => (
        <SourceIcon
          key={source.id}
          source={source}
          onClick={() => onSourceClick?.(source)}
        />
      ))}
    </div>
  )
}
