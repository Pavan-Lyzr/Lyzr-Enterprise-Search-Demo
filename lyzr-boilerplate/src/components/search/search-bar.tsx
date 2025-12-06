"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, MessageCircle, ArrowUp, Globe } from "lucide-react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface SearchBarProps {
  defaultValue?: string
  mode?: "search" | "chat"
  onModeChange?: (mode: "search" | "chat") => void
  onSearch?: (query: string) => void
  className?: string
  size?: "default" | "large"
  autoFocus?: boolean
}

export function SearchBar({
  defaultValue = "",
  mode = "search",
  onModeChange,
  onSearch,
  className,
  size = "default",
  autoFocus = false,
}: SearchBarProps) {
  const [query, setQuery] = React.useState(defaultValue)
  const [currentMode, setCurrentMode] = React.useState(mode)
  const [externalSearch, setExternalSearch] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const router = useRouter()

  React.useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus()
    }
  }, [autoFocus])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      if (onSearch) {
        onSearch(query)
      } else {
        router.push(`/search?q=${encodeURIComponent(query)}&mode=${currentMode}${externalSearch ? '&external=true' : ''}`)
      }
    }
  }

  const handleModeChange = (newMode: "search" | "chat") => {
    setCurrentMode(newMode)
    onModeChange?.(newMode)
  }

  const isLarge = size === "large"

  return (
    <TooltipProvider>
      <div className={cn("w-full", className)}>
        <form onSubmit={handleSubmit}>
          <div
            className={cn(
              "relative flex flex-col bg-card border border-border rounded-2xl shadow-lg transition-all",
              "hover:shadow-xl hover:border-primary/30",
              "focus-within:shadow-xl focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10",
              isLarge ? "px-4 py-3" : "px-3 py-2"
            )}
          >
            <div className="flex items-center">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  currentMode === "search"
                    ? "Search across your knowledge base..."
                    : "Ask anything about your work..."
                }
                className={cn(
                  "flex-1 bg-transparent border-none outline-none placeholder:text-muted-foreground/60",
                  isLarge ? "text-lg" : "text-base"
                )}
              />
            </div>

            <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleModeChange("search")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                    currentMode === "search"
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <Search className="size-3.5" />
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange("chat")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                    currentMode === "chat"
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <MessageCircle className="size-3.5" />
                  Chat
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setExternalSearch(!externalSearch)}
                  className="flex items-center gap-2 text-xs"
                >
                  <Globe className={cn("size-3.5", externalSearch ? "text-blue-500" : "text-muted-foreground")} />
                  <span className={cn("text-muted-foreground", externalSearch && "text-blue-500")}>External</span>
                  <div 
                    className={cn(
                      "relative w-8 h-4 rounded-full transition-colors",
                      externalSearch ? "bg-blue-500" : "bg-muted"
                    )}
                  >
                    <div 
                      className={cn(
                        "absolute top-0.5 size-3 bg-white rounded-full shadow-sm transition-transform",
                        externalSearch ? "translate-x-4" : "translate-x-0.5"
                      )}
                    />
                  </div>
                </button>

                <button
                  type="submit"
                  className={cn(
                    "flex items-center justify-center rounded-lg bg-gradient-to-r from-[#603BFC] to-[#A94FA1] text-white transition-all hover:opacity-90",
                    "size-8"
                  )}
                >
                  <ArrowUp className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </TooltipProvider>
  )
}
