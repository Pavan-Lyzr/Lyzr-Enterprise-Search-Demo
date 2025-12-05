"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Send, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"

interface FollowUpQuestion {
  id: string
  text: string
}

interface FollowUpsProps {
  suggestions?: FollowUpQuestion[]
  onAsk?: (question: string) => void
  className?: string
}

export function FollowUps({ suggestions = [], onAsk, className }: FollowUpsProps) {
  const [query, setQuery] = React.useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      onAsk?.(query)
      setQuery("")
    }
  }

  const handleSuggestionClick = (question: string) => {
    onAsk?.(question)
  }

  return (
    <div className={cn("space-y-4", className)}>
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a follow-up question..."
            className={cn(
              "w-full px-4 py-3 pr-12 bg-card border border-border rounded-xl",
              "placeholder:text-muted-foreground/60",
              "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50",
              "transition-all"
            )}
          />
          <Button
            type="submit"
            size="icon"
            variant="ghost"
            className="absolute right-2 top-1/2 -translate-y-1/2 size-8"
            disabled={!query.trim()}
          >
            <Send className="size-4" />
          </Button>
        </div>
      </form>

      {suggestions.length > 0 && (
        <div className="space-y-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.id}
              className={cn(
                "w-full flex items-center justify-between gap-3 px-4 py-3 text-left",
                "bg-card border border-border rounded-xl",
                "hover:bg-muted/50 hover:border-primary/30 transition-all group"
              )}
              onClick={() => handleSuggestionClick(suggestion.text)}
            >
              <span className="text-sm text-foreground">{suggestion.text}</span>
              <Send className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
