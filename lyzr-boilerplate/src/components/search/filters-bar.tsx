"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar, User, FileType, History, ChevronDown, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export interface FilterValue {
  time?: string
  person?: string
  type?: string
  history?: boolean
}

interface FiltersBarProps {
  filters?: FilterValue
  onFiltersChange?: (filters: FilterValue) => void
  className?: string
}

const timeOptions = [
  { value: "anytime", label: "Anytime" },
  { value: "today", label: "Today" },
  { value: "week", label: "Past week" },
  { value: "month", label: "Past month" },
  { value: "year", label: "Past year" },
]

const typeOptions = [
  { value: "all", label: "All types" },
  { value: "document", label: "Documents" },
  { value: "message", label: "Messages" },
  { value: "email", label: "Emails" },
  { value: "spreadsheet", label: "Spreadsheets" },
  { value: "presentation", label: "Presentations" },
]

interface FilterButtonProps {
  icon: React.ReactNode
  label: string
  value?: string
  options: { value: string; label: string }[]
  onChange?: (value: string) => void
  className?: string
}

function FilterButton({
  icon,
  label,
  value,
  options,
  onChange,
  className,
}: FilterButtonProps) {
  const [open, setOpen] = React.useState(false)
  const selectedOption = options.find((o) => o.value === value) || options[0]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-8 gap-1.5 text-xs font-medium",
            value && value !== options[0].value && "border-primary/50 bg-primary/5",
            className
          )}
        >
          {icon}
          <span>{selectedOption.label}</span>
          <ChevronDown className="size-3 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-48 p-1">
        {options.map((option) => (
          <button
            key={option.value}
            className={cn(
              "w-full px-3 py-2 text-sm text-left rounded-md transition-colors",
              "hover:bg-muted",
              option.value === value && "bg-primary/10 text-primary"
            )}
            onClick={() => {
              onChange?.(option.value)
              setOpen(false)
            }}
          >
            {option.label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}

export function FiltersBar({ filters = {}, onFiltersChange, className }: FiltersBarProps) {
  const hasActiveFilters =
    (filters.time && filters.time !== "anytime") ||
    filters.person ||
    (filters.type && filters.type !== "all") ||
    filters.history

  const handleFilterChange = (key: keyof FilterValue, value: string | boolean) => {
    onFiltersChange?.({ ...filters, [key]: value })
  }

  const clearFilters = () => {
    onFiltersChange?.({})
  }

  return (
    <div className={cn("flex items-center gap-2 flex-wrap", className)}>
      <FilterButton
        icon={<Calendar className="size-3.5" />}
        label="Time"
        value={filters.time || "anytime"}
        options={timeOptions}
        onChange={(value) => handleFilterChange("time", value)}
      />

      <Button
        variant="outline"
        size="sm"
        className="h-8 gap-1.5 text-xs font-medium"
      >
        <User className="size-3.5" />
        <span>Who from</span>
        <ChevronDown className="size-3 opacity-50" />
      </Button>

      <FilterButton
        icon={<FileType className="size-3.5" />}
        label="Type"
        value={filters.type || "all"}
        options={typeOptions}
        onChange={(value) => handleFilterChange("type", value)}
      />

      <Button
        variant={filters.history ? "secondary" : "outline"}
        size="sm"
        className={cn(
          "h-8 gap-1.5 text-xs font-medium",
          filters.history && "border-primary/50 bg-primary/10"
        )}
        onClick={() => handleFilterChange("history", !filters.history)}
      >
        <History className="size-3.5" />
        <span>My history</span>
      </Button>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
          onClick={clearFilters}
        >
          <X className="size-3" />
          Clear
        </Button>
      )}
    </div>
  )
}
