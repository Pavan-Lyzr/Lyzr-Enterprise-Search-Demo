"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, MessageCircle, ArrowUp, Globe, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { TooltipProvider } from "@/components/ui/tooltip"
import { defaultSources, SourceConfig } from "./source-icons"

interface SearchBarProps {
  defaultValue?: string
  mode?: "search" | "chat"
  onModeChange?: (mode: "search" | "chat") => void
  onSearch?: (query: string, sources?: string[]) => void
  onAddSourceRef?: (addSource: (sourceId: string) => void) => void
  excludedSources?: string[]
  onExcludedSourcesChange?: (sources: string[]) => void
  className?: string
  size?: "default" | "large"
  autoFocus?: boolean
}

// Parse @ mentions from query text
function parseQuery(query: string): { text: string; sources: string[] } {
  const sourceMap: Record<string, string> = {
    'slack': 'slack',
    'gmail': 'gmail',
    'github': 'github',
    'gcal': 'calendar',
    'calendar': 'calendar',
    'linear': 'linear',
    'notion': 'notion',
  }
  
  // Match @SourceName patterns (case-insensitive) - match word boundaries
  const mentionRegex = /@(\w+)/gi
  const matches = query.match(mentionRegex) || []
  const sources: string[] = []
  
  // Extract unique sources
  matches.forEach(match => {
    const sourceName = match.slice(1).toLowerCase()
    const mappedSource = sourceMap[sourceName]
    if (mappedSource && !sources.includes(mappedSource)) {
      sources.push(mappedSource)
    }
  })
  
  // Remove @ mentions from query text - be more aggressive with removal
  // Remove @mention followed by optional spaces, handling cases like "text @slack and @github text"
  let text = query
  if (matches.length > 0) {
    matches.forEach(match => {
      const sourceName = match.slice(1).toLowerCase()
      const mappedSource = sourceMap[sourceName]
      if (mappedSource) {
        // Remove @mention with optional spaces before and after
        // This handles: "text @slack and @github text" -> "text and text"
        text = text.replace(new RegExp(`\\s*@${sourceName}\\s*`, 'gi'), ' ')
      }
    })
    // Clean up multiple spaces and trim
    text = text.replace(/\s+/g, ' ').trim()
  }
  
  return { text, sources }
}

// Format query with @ mentions
function formatQuery(text: string, sources: string[]): string {
  const sourceNames: Record<string, string> = {
    'slack': 'Slack',
    'gmail': 'Gmail',
    'github': 'GitHub',
    'calendar': 'GCal',
    'linear': 'Linear',
    'notion': 'Notion',
  }
  
  const mentions = sources.map(s => `@${sourceNames[s] || s}`).join(' ')
  return mentions ? `${mentions} ${text}`.trim() : text
}

interface SourceChipProps {
  source: SourceConfig & { isExcluded?: boolean }
  onRemove: () => void
}

function SourceChip({ source, onRemove }: SourceChipProps) {
  const isExcluded = source.isExcluded || false
  return (
    <div className={cn(
      "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium",
      isExcluded 
        ? "bg-destructive/10 text-destructive border border-destructive/20" 
        : "bg-primary/10 text-primary"
    )}>
      <span>@{source.name}</span>
      {isExcluded && (
        <span className="text-[10px] opacity-70">(excluded)</span>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onRemove()
        }}
        className={cn(
          "rounded-full p-0.5 transition-colors",
          isExcluded ? "hover:bg-destructive/20" : "hover:bg-primary/20"
        )}
      >
        <X className="size-3" />
      </button>
    </div>
  )
}

export function SearchBar({
  defaultValue = "",
  mode = "search",
  onModeChange,
  onSearch,
  onAddSourceRef,
  excludedSources = [],
  onExcludedSourcesChange,
  className,
  size = "default",
  autoFocus = false,
}: SearchBarProps) {
  const [rawQuery, setRawQuery] = React.useState(defaultValue)
  const [selectedSources, setSelectedSources] = React.useState<string[]>([])
  const [currentMode, setCurrentMode] = React.useState(mode)
  const [externalSearch, setExternalSearch] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const router = useRouter()
  
  // COMMENTED OUT: Feature that syncs excluded sources to chips - causing render loop issues
  // Create a stable string representation of excludedSources to use as dependency
  // This prevents the effect from running when only the array reference changes
  // const excludedSourcesKey = React.useMemo(() => {
  //   const sources = excludedSources || []
  //   return [...sources].sort().join(',')
  // }, [excludedSources])
  
  // Track previous excluded sources key to detect actual changes
  // const prevExcludedSourcesKeyRef = React.useRef<string>('')
  // const prevExcludedSourcesRef = React.useRef<string[]>([])
  
  // Sync excluded sources from parent - add them as chips in search bar
  // When a source is excluded, add it as a chip. When re-included, remove it.
  // React.useEffect(() => {
  //   const prevKey = prevExcludedSourcesKeyRef.current
  //   const currentKey = excludedSourcesKey
  //   const prevExcluded = prevExcludedSourcesRef.current
  //   const currentExcluded = excludedSources || []
    
  //   // Only update if the key actually changed (values changed, not just reference)
  //   // This early return prevents infinite loops when excludedSources is recreated with same values
  //   if (prevKey === currentKey) {
  //     return
  //   }
    
  //   // Update refs AFTER we've determined there's a change
  //   prevExcludedSourcesKeyRef.current = currentKey
  //   prevExcludedSourcesRef.current = currentExcluded
    
  //   // Now update selectedSources based on the changes
  //   setSelectedSources(prev => {
  //     let newSources = [...prev]
  //     let hasUpdates = false
      
  //     // Add newly excluded sources (sources in current but not in previous)
  //     currentExcluded.forEach((excluded: string) => {
  //       if (!prevExcluded.includes(excluded) && !newSources.includes(excluded)) {
  //         newSources.push(excluded)
  //         hasUpdates = true
  //       }
  //     })
      
  //     // Remove re-included sources (sources in previous but not in current)
  //     newSources = newSources.filter(id => {
  //       // Keep if: not in prevExcluded OR still in currentExcluded
  //       // Remove if: was in prevExcluded but not in currentExcluded
  //       if (prevExcluded.includes(id) && !currentExcluded.includes(id)) {
  //         hasUpdates = true
  //         return false
  //       }
  //       return true
  //     })
      
  //     // Only return new array if there were actual changes
  //     return hasUpdates ? newSources : prev
  //   })
  // }, [excludedSources, excludedSourcesKey])

  // Expose addSource function to parent via callback
  // Use functional update to avoid dependency on selectedSources (prevents re-creation)
  const addSource = React.useCallback((sourceId: string) => {
    setSelectedSources(prev => {
      if (!prev.includes(sourceId)) {
        return [...prev, sourceId]
      }
      return prev
    })
    // Focus input after adding source
    setTimeout(() => {
      inputRef.current?.focus()
    }, 0)
  }, []) // No dependencies - uses functional update

  // Store addSource in ref to keep it stable
  const addSourceRef = React.useRef(addSource)
  addSourceRef.current = addSource

  React.useEffect(() => {
    if (onAddSourceRef) {
      // Pass a stable wrapper that always calls the latest addSource
      onAddSourceRef((sourceId: string) => {
        addSourceRef.current(sourceId)
      })
    }
  }, [onAddSourceRef]) // Only depend on onAddSourceRef, not addSource

  // Parse initial query - only on mount, not on every defaultValue change
  // This prevents resetting state when user is actively adding sources
  const hasInitialized = React.useRef(false)
  React.useEffect(() => {
    if (!hasInitialized.current && defaultValue) {
      const parsed = parseQuery(defaultValue)
      setSelectedSources(parsed.sources)
      setRawQuery(parsed.text)
      hasInitialized.current = true
    }
  }, [defaultValue])

  React.useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus()
    }
  }, [autoFocus])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    
    // Parse @ mentions from input
    const parsed = parseQuery(value)
    
    // Update sources from @ mentions - merge with existing sources
    // This ensures all @ mentions are preserved, even when typing multiple ones
    setSelectedSources(prev => {
      // Merge previous sources with new ones from parsing
      const allSources = [...prev, ...parsed.sources]
      // Remove duplicates while preserving order
      const uniqueSources = Array.from(new Set(allSources))
      return uniqueSources
    })
    
    // Always remove @ mentions from the input text immediately
    // This ensures @ mentions appear as chips, not in the text
    if (value.includes('@')) {
      // There are @ mentions - remove them immediately and update input value directly
      const cleanedText = parsed.text
      setRawQuery(cleanedText)
      
      // Update the input value directly to remove @ mentions immediately
      if (inputRef.current) {
        const cursorPos = e.target.selectionStart || 0
        const beforeCursor = value.substring(0, cursorPos)
        const parsedBefore = parseQuery(beforeCursor)
        const newCursorPos = parsedBefore.text.length
        
        // Update input value directly
        inputRef.current.value = cleanedText
        
        // Set cursor position after removing @ mentions
        requestAnimationFrame(() => {
          if (inputRef.current) {
            inputRef.current.setSelectionRange(newCursorPos, newCursorPos)
          }
        })
      }
    } else {
      // No @ mentions, just update normally
      setRawQuery(value)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const queryText = rawQuery.trim()
    if (queryText || selectedSources.length > 0) {
      if (onSearch) {
        onSearch(queryText, selectedSources.length > 0 ? selectedSources : undefined)
      } else {
        const fullQuery = formatQuery(queryText, selectedSources)
        router.push(`/search?q=${encodeURIComponent(fullQuery)}&mode=${currentMode}${externalSearch ? '&external=true' : ''}`)
      }
    }
  }

  const handleModeChange = (newMode: "search" | "chat") => {
    setCurrentMode(newMode)
    onModeChange?.(newMode)
  }

  const removeSource = (sourceId: string) => {
    setSelectedSources(prev => prev.filter((id: string) => id !== sourceId))
    // If it was an excluded source, remove it from excluded list
    if (onExcludedSourcesChange && excludedSources && excludedSources.includes(sourceId)) {
      onExcludedSourcesChange(excludedSources.filter((id: string) => id !== sourceId))
    }
    // Remove @ mention from input
    const sourceNames: Record<string, string> = {
      'slack': 'Slack',
      'gmail': 'Gmail',
      'github': 'GitHub',
      'calendar': 'GCal',
      'linear': 'Linear',
      'notion': 'Notion',
    }
    const mentionToRemove = `@${sourceNames[sourceId] || sourceId}`
    setRawQuery(prev => prev.replace(new RegExp(mentionToRemove, 'gi'), '').trim())
    inputRef.current?.focus()
  }

  const isLarge = size === "large"
  const selectedSourceConfigs = selectedSources
    .map((id: string) => {
      const source = defaultSources.find(s => s.id === id)
      if (source) {
        return { ...source, isExcluded: excludedSources ? excludedSources.includes(id) : false }
      }
      return null
    })
    .filter((s): s is SourceConfig & { isExcluded: boolean } => s !== null)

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
            {/* Source chips and input */}
            <div className="flex items-center flex-wrap gap-2 min-h-[24px]">
              {selectedSourceConfigs.map((source) => (
                <SourceChip
                  key={source.id}
                  source={source}
                  onRemove={() => removeSource(source.id)}
                />
              ))}
              <input
                ref={inputRef}
                type="text"
                value={rawQuery}
                onChange={handleInputChange}
                placeholder={
                  selectedSources.length > 0
                    ? "Type your search query..."
                    : currentMode === "search"
                    ? "Search across your knowledge base... (try @Slack @Linear)"
                    : "Ask anything about your work..."
                }
                className={cn(
                  "flex-1 bg-transparent border-none outline-none placeholder:text-muted-foreground/60 min-w-[200px]",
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

// Export helper function for use in other components
export function useSourceMentions(query: string): { text: string; sources: string[] } {
  return React.useMemo(() => parseQuery(query), [query])
}
