"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { SearchBar } from "@/components/search/search-bar"
import { QuickSources, SourceConfig, defaultSources } from "@/components/search/source-icons"
import { Clock, FileText, MessageSquare, Search, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

interface RecentSearch {
  id: string
  query: string
  type: "search" | "chat"
  time: string
  source?: string
  snippet?: string
}

const recentSearches: RecentSearch[] = [
  { 
    id: "1",
    query: "Q4 revenue projections", 
    type: "search", 
    time: "2 hours ago",
    source: "Finance Report",
    snippet: "Q4 revenue is projected to reach $12.5M, a 23% increase from Q3..."
  },
  { 
    id: "2",
    query: "Engineering team OKRs", 
    type: "chat", 
    time: "Yesterday",
    source: "Confluence",
    snippet: "Key objectives: Ship v2.0 by December, reduce load time by 40%..."
  },
  { 
    id: "3",
    query: "Product roadmap 2025", 
    type: "search", 
    time: "2 days ago",
    source: "Notion",
    snippet: "Strategic initiatives for 2025 include AI integration, mobile app..."
  },
  { 
    id: "4",
    query: "Budget allocation Q1", 
    type: "search", 
    time: "3 days ago",
    source: "Google Drive",
    snippet: "Marketing: 35%, R&D: 40%, Operations: 15%, Admin: 10%..."
  },
]

function RecentSearchCard({ search }: { search: RecentSearch }) {
  return (
    <Link href={`/search?q=${encodeURIComponent(search.query)}&mode=${search.type}`}>
      <div className="group flex items-start gap-3 p-3 rounded-xl hover:bg-muted/60 transition-colors cursor-pointer">
        <div className={cn(
          "size-8 rounded-lg flex items-center justify-center shrink-0",
          search.type === "chat" ? "bg-purple-500/10" : "bg-primary/10"
        )}>
          {search.type === "chat" ? (
            <MessageSquare className="size-4 text-purple-500" />
          ) : (
            <Search className="size-4 text-primary" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
            {search.query}
          </h3>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
            {search.source && (
              <>
                <FileText className="size-3" />
                <span>{search.source}</span>
                <span>·</span>
              </>
            )}
            <Clock className="size-3" />
            <span>{search.time}</span>
          </div>
        </div>
        <ArrowRight className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1" />
      </div>
    </Link>
  )
}

export default function HomePage() {
  const [greeting, setGreeting] = React.useState("Welcome")
  const [excludedSources, setExcludedSources] = React.useState<string[]>([])
  const router = useRouter()
  const addSourceRef = React.useRef<((sourceId: string) => void) | null>(null)
  
  React.useEffect(() => {
    setGreeting(getGreeting())
  }, [])

  const handleSearch = (query: string, sources?: string[]) => {
    if (!query.trim() && (!sources || sources.length === 0)) return
    
    const params = new URLSearchParams()
    params.set('q', query.trim())
    if (sources && sources.length > 0) {
      params.set('sources', sources.join(','))
    }
    router.push(`/search?${params.toString()}`)
  }

  const handleSourceClick = (source: SourceConfig) => {
    // Add source as chip in SearchBar instead of navigating
    // Defer the call to avoid updating SearchBar state during HomePage render
    if (addSourceRef.current) {
      setTimeout(() => {
        addSourceRef.current?.(source.id)
      }, 0)
    }
  }

  const handleSourceExclude = (sourceId: string) => {
    // Exclude source - add to excluded list
    // The SearchBar's useEffect will automatically add it to selectedSources as a chip
    setExcludedSources(prev => {
      if (!prev.includes(sourceId)) {
        return [...prev, sourceId]
      }
      return prev
    })
  }

  const handleSourceInclude = (sourceId: string) => {
    // Re-include source - remove from excluded list
    // The SearchBar will handle removing the chip when excludedSources changes
    setExcludedSources(prev => {
      if (prev.includes(sourceId)) {
        return prev.filter(id => id !== sourceId)
      }
      return prev
    })
  }

  // Store the addSource callback in a ref to avoid calling it during render
  const handleAddSourceRef = React.useCallback((addSource: (sourceId: string) => void) => {
    addSourceRef.current = addSource
  }, [])

  return (
    <AppShell title="Home">
      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          <div className="w-full max-w-2xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-semibold text-foreground tracking-tight">
                {greeting}, Vidur
              </h1>
              <p className="text-lg text-muted-foreground">
                Search across all your company wide knowledge sources
              </p>
            </div>

            <SearchBar 
              size="large" 
              autoFocus 
              onSearch={handleSearch}
              excludedSources={excludedSources}
              onExcludedSourcesChange={setExcludedSources}
              onAddSourceRef={handleAddSourceRef}
            />

            <div className="pb-4">
              <QuickSources 
                sources={defaultSources}
                excludedSources={excludedSources}
                onSourceClick={handleSourceClick}
                onSourceExclude={handleSourceExclude}
                onSourceInclude={handleSourceInclude}
                showAddButton={false}
              />
            </div>

            <div className="pt-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">Continue where you left off</span>
                <Link 
                  href="/history" 
                  className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1"
                >
                  View all
                  <ArrowRight className="size-3" />
                </Link>
              </div>
              
              <div className="space-y-1">
                {recentSearches.map((search) => (
                  <RecentSearchCard key={search.id} search={search} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
