"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, MessageCircle, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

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

  const handleModeChange = (value: string) => {
    const newMode = value as "search" | "chat"
    setCurrentMode(newMode)
    onModeChange?.(newMode)
  }

  const isLarge = size === "large"

  return (
    <div className={cn("w-full", className)}>
      <form onSubmit={handleSubmit}>
        <div
          className={cn(
            "relative flex items-center bg-card border border-border rounded-2xl shadow-lg transition-all",
            "hover:shadow-xl hover:border-primary/30",
            "focus-within:shadow-xl focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10",
            isLarge ? "px-4 py-3" : "px-3 py-2"
          )}
        >
          <Tabs value={currentMode} onValueChange={handleModeChange} className="shrink-0">
            <TabsList className="h-9 bg-muted/50">
              <TabsTrigger value="search" className="gap-1.5 text-xs px-3">
                <Search className="size-3.5" />
                Search
              </TabsTrigger>
              <TabsTrigger value="chat" className="gap-1.5 text-xs px-3">
                <MessageCircle className="size-3.5" />
                Chat
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex-1 flex items-center ml-3">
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

          <div className="flex items-center gap-2 ml-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
              <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-medium">
                {currentMode === "chat" ? "Shift" : ""}
              </kbd>
              {currentMode === "chat" && <span>+</span>}
              <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-medium">Enter</kbd>
            </div>
            <button
              type="submit"
              className={cn(
                "flex items-center justify-center rounded-xl bg-gradient-to-r from-[#603BFC] to-[#A94FA1] text-white transition-all hover:opacity-90",
                isLarge ? "size-10" : "size-8"
              )}
            >
              <Sparkles className={isLarge ? "size-5" : "size-4"} />
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
