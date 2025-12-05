"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, MessageCircle, ArrowUp } from "lucide-react"
import { cn } from "@/lib/utils"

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
        router.push(`/search?q=${encodeURIComponent(query)}&mode=${currentMode}`)
      }
    }
  }

  const handleModeChange = (newMode: "search" | "chat") => {
    setCurrentMode(newMode)
    onModeChange?.(newMode)
  }

  const isLarge = size === "large"

  return (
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
      </form>
    </div>
  )
}
