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
  dynamicTypeOptions?: Array<{ value: string; label: string; count?: number }>
  disabled?: boolean
}

const timeOptions = [
  { value: "anytime", label: "Anytime" },
  { value: "today", label: "Today" },
  { value: "week", label: "Past week" },
  { value: "month", label: "Past month" },
  { value: "year", label: "Past year" },
]

const defaultTypeOptions = [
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

interface FilterButtonProps {
  icon: React.ReactNode
  label: string
  value?: string
  options: { value: string; label: string }[]
  onChange?: (value: string) => void
  className?: string
  disabled?: boolean
}

function FilterButton({
  icon,
  value,
  options,
  onChange,
  className,
  disabled = false,
}: FilterButtonProps) {
  const [open, setOpen] = React.useState(false)
  const selectedOption = options.find((o) => o.value === value) || options[0]

  return (
    <Popover open={open && !disabled} onOpenChange={(open) => !disabled && setOpen(open)}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          className={cn(
            "h-8 gap-1.5 text-xs font-medium",
            value && value !== options[0].value && "border-primary/50 bg-primary/5",
            disabled && "opacity-50 cursor-not-allowed",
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
            disabled={disabled}
            className={cn(
              "w-full px-3 py-2 text-sm text-left rounded-md transition-colors",
              "hover:bg-muted",
              option.value === value && "bg-primary/10 text-primary",
              disabled && "opacity-50 cursor-not-allowed"
            )}
            onClick={() => {
              if (!disabled) {
                onChange?.(option.value)
                setOpen(false)
              }
            }}
          >
            {option.label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}

export function FiltersBar({ filters = {}, onFiltersChange, className, dynamicTypeOptions, disabled = false }: FiltersBarProps) {
  const hasActiveFilters =
    (filters.time && filters.time !== "anytime") ||
    filters.person ||
    (filters.type && filters.type !== "all") ||
    filters.history

  const handleFilterChange = (key: keyof FilterValue, value: string | boolean) => {
    if (!disabled) {
      onFiltersChange?.({ ...filters, [key]: value })
    }
  }

  const clearFilters = () => {
    if (!disabled) {
      onFiltersChange?.({})
    }
  }

  // Use dynamic type options if provided, otherwise use defaults
  const typeOptions = React.useMemo(() => {
    if (dynamicTypeOptions && dynamicTypeOptions.length > 0) {
      return [
        { value: "all", label: "All types" },
        ...dynamicTypeOptions.map(opt => ({
          value: opt.value,
          label: `${opt.label}${opt.count !== undefined ? ` (${opt.count})` : ''}`
        }))
      ]
    }
    return defaultTypeOptions
  }, [dynamicTypeOptions])

  return (
    <div className={cn("flex items-center gap-2 flex-wrap", className, disabled && "opacity-40 pointer-events-none cursor-not-allowed")}>
      <FilterButton
        icon={<Calendar className="size-3.5" />}
        label="Time"
        value={filters.time || "anytime"}
        options={timeOptions}
        onChange={(value) => handleFilterChange("time", value)}
        disabled={disabled}
      />

      <Button
        variant="outline"
        size="sm"
        disabled={disabled}
        className={cn(
          "h-8 gap-1.5 text-xs font-medium",
          disabled && "cursor-not-allowed"
        )}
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
        disabled={disabled}
      />

      <Button
        variant={filters.history ? "secondary" : "outline"}
        size="sm"
        disabled={disabled}
        className={cn(
          "h-8 gap-1.5 text-xs font-medium",
          filters.history && "border-primary/50 bg-primary/10",
          disabled && "cursor-not-allowed"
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
          disabled={disabled}
          className={cn(
            "h-8 gap-1 text-xs text-muted-foreground hover:text-foreground",
            disabled && "cursor-not-allowed"
          )}
          onClick={clearFilters}
        >
          <X className="size-3" />
          Clear
        </Button>
      )}
    </div>
  )
}
