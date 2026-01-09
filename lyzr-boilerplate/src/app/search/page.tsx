"use client"

import * as React from "react"
import { Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { SearchBar } from "@/components/search/search-bar"
import { FiltersBar, FilterValue } from "@/components/search/filters-bar"
import { AnswerPanel, AnswerPanelSkeleton } from "@/components/search/answer-panel"
import { DocumentCard, PeopleGroup, DocumentResult, PersonResult } from "@/components/search/result-cards"
import { SourceFiltersSidebar, SourceFilter } from "@/components/search/source-filters-sidebar"
import { useAgenticSearch, type SearchResult } from "@/hooks/use-agentic-search"
import { Search, ChevronRight, HelpCircle, Bell, User } from "lucide-react"
import { Button } from "@/components/ui/button"

function SearchHeader() {
  return (
    <header className="flex items-center justify-between px-6 py-3 border-b border-border bg-card">
      <h1 className="text-lg font-semibold text-foreground">Search</h1>
      
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <HelpCircle className="size-4" />
        </Button>
        <Button variant="ghost" size="sm" className="text-muted-foreground relative">
          <Bell className="size-4" />
          <span className="absolute top-1 right-1 size-2 bg-primary rounded-full" />
        </Button>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <User className="size-4" />
        </Button>
      </div>
    </header>
  )
}

function SearchPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const urlQuery = searchParams.get("q") || ""
  const urlSourcesParam = searchParams.get("sources")
  const urlSources = urlSourcesParam ? urlSourcesParam.split(',').filter(Boolean) : []
  
  const {
    answer,
    citations,
    results,
    followUps,
    searchSteps,
    isStreaming,
    isLoading,
    isSearchingSources,
    search,
    toggleStepExpanded,
    askFollowUp,
    error,
  } = useAgenticSearch()

  const [filters, setFilters] = React.useState<FilterValue>({})
  const [selectedSources, setSelectedSources] = React.useState<string[]>(
    urlSources.length > 0 ? urlSources : ["all"]
  )
  // Track excluded sources (sources that should be filtered out)
  // These are sources that were excluded via the cross icon on home page
  const [excludedSources] = React.useState<string[]>([])
  const lastSearchedQueryRef = React.useRef<string>("")
  const hasInitializedRef = React.useRef<boolean>(false)

  // Perform the actual search (NO filters - filters are applied client-side)
  // Use ref to access search function to avoid dependency issues that cause re-renders
  const searchRef = React.useRef(search)
  React.useEffect(() => {
    searchRef.current = search
  }, [search])

  // Search when URL query changes (like browser back/forward or direct URL)
  // Only trigger on actual query changes, NOT on filter changes
  React.useEffect(() => {
    const trimmedQuery = urlQuery.trim()
    const urlSources = urlSourcesParam ? urlSourcesParam.split(',').filter(Boolean) : undefined
    
    // Create a unique key for this search (query + sources)
    const searchKey = `${trimmedQuery}::${urlSources ? urlSources.sort().join(',') : 'all'}`
    const lastSearchKey = lastSearchedQueryRef.current
    
    // Skip if no query
    if (!trimmedQuery) return
    
    // Skip if this is the same search we already did
    if (searchKey === lastSearchKey && hasInitializedRef.current) {
      return
    }
    
    // New search detected - update ref IMMEDIATELY to prevent duplicate calls
    // Do this before any state updates so if effect runs again, it will see ref is set
    lastSearchedQueryRef.current = searchKey
    hasInitializedRef.current = true
    
    // Update selected sources
    if (urlSources && urlSources.length > 0) {
      setSelectedSources(urlSources)
    } else {
      setSelectedSources(['all'])
    }
    
    // Call search
    if (searchRef.current) {
      searchRef.current(trimmedQuery, urlSources && urlSources.length > 0 ? { sources: urlSources } : undefined)
    }
  }, [urlQuery, urlSourcesParam])

  // Parse @ mentions from query
  const parseQuery = React.useCallback((query: string): { text: string; sources: string[] } => {
    const sourceMap: Record<string, string> = {
      'slack': 'slack',
      'gmail': 'gmail',
      'github': 'github',
      'gcal': 'calendar',
      'calendar': 'calendar',
      'linear': 'linear',
      'notion': 'notion',
    }
    
    const mentionRegex = /@(\w+)/gi
    const matches = query.match(mentionRegex) || []
    const sources: string[] = []
    
    matches.forEach(match => {
      const sourceName = match.slice(1).toLowerCase()
      const mappedSource = sourceMap[sourceName]
      if (mappedSource && !sources.includes(mappedSource)) {
        sources.push(mappedSource)
      }
    })
    
    const text = query.replace(mentionRegex, '').trim()
    return { text, sources }
  }, [])

  // Handle search from SearchBar - update URL and search
  const handleSearch = React.useCallback((newQuery: string, sources?: string[]) => {
    // Parse @ mentions from query
    const parsed = parseQuery(newQuery)
    const queryText = parsed.text || newQuery.trim()
    const querySources = sources || parsed.sources
    
    if (!queryText && (!querySources || querySources.length === 0)) return
    
    // Update selected sources for UI first
    if (querySources && querySources.length > 0) {
      setSelectedSources(querySources)
    } else {
      setSelectedSources(['all'])
    }
    
    // Update URL immediately (like normal search engines)
    // The useEffect watching urlQuery will automatically trigger the search
    const params = new URLSearchParams()
    params.set('q', queryText || newQuery)
    if (querySources && querySources.length > 0) {
      params.set('sources', querySources.join(','))
    }
    router.replace(`/search?${params.toString()}`, { scroll: false })
  }, [router, parseQuery])
  
  // Filters are applied client-side only - NO re-search on filter change
  // This enables optimistic rendering - filters work instantly on cached results

  // Sort results by time (newest first), then by relevance as tiebreaker
  const sortedResults = React.useMemo(() => {
    if (results.length === 0) return []
    
    const sorted = [...results].sort((a, b) => {
      // Get timestamp from SearchResult (raw ISO string)
      const timestampA = a.timestamp
      const timestampB = b.timestamp
      
      // Parse dates - use 0 for missing dates (will sort to end)
      let timeA = 0
      let timeB = 0
      
      if (timestampA) {
        try {
          const parsedA = new Date(timestampA)
          if (!isNaN(parsedA.getTime())) {
            timeA = parsedA.getTime()
          }
        } catch {
          timeA = 0
        }
      }
      
      if (timestampB) {
        try {
          const parsedB = new Date(timestampB)
          if (!isNaN(parsedB.getTime())) {
            timeB = parsedB.getTime()
          }
        } catch {
          timeB = 0
        }
      }
      
      // Sort by time first (newest first)
      // If both have dates, newest first
      // If only one has date, prioritize it
      // If neither has date, use relevance
      if (timeA > 0 && timeB > 0) {
        // Both have dates - newest first
        return timeB - timeA
      } else if (timeA > 0 && timeB === 0) {
        // A has date, B doesn't - A comes first
        return -1
      } else if (timeA === 0 && timeB > 0) {
        // B has date, A doesn't - B comes first
        return 1
      }
      
      // Neither has date or both are 0 - sort by relevance as tiebreaker
      const scoreA = 'score' in a ? (typeof a.score === 'number' ? a.score : 0) : 0
      const scoreB = 'score' in b ? (typeof b.score === 'number' ? b.score : 0) : 0
      return scoreB - scoreA // Higher score first
    })
    
    return sorted
  }, [results])
  
  // Apply ALL filters client-side for optimistic rendering (no API calls on filter change)
  const filteredResults = React.useMemo(() => {
    let filtered = sortedResults
    
    // 1. Exclude sources (sources that were explicitly excluded via cross icon)
    // These appear as @source chips but should be excluded from results
    if (excludedSources.length > 0) {
      filtered = filtered.filter((r) => {
        const source = r.source.toLowerCase()
        const sourceMap: Record<string, string[]> = {
          'gmail': ['gmail'],
          'drive': ['drive', 'google-drive'],
          'notion': ['notion'],
          'github': ['github'],
          'slack': ['slack'],
          'confluence': ['confluence'],
          'jira': ['jira'],
          'linear': ['linear'],
          'calendar': ['google-calendar', 'calendar'],
        }
        // Check if this result's source matches any excluded source
        return !excludedSources.some((excluded: string) => {
          const mapped = sourceMap[excluded] || [excluded]
          return mapped.some(m => source.includes(m.toLowerCase()))
        })
      })
    }
    
    // 2. Source filter (include only selected sources, or all if 'all' is selected)
    // Note: selectedSources may include excluded sources (they show as chips)
    // So we filter out excluded sources from the include list
    const includedSources = selectedSources.filter((s: string) => s !== 'all' && !excludedSources.includes(s))
    if (includedSources.length > 0) {
      filtered = filtered.filter((r) => {
        const source = r.source.toLowerCase()
        const sourceMap: Record<string, string[]> = {
          'gmail': ['gmail'],
          'drive': ['drive', 'google-drive'],
          'notion': ['notion'],
          'github': ['github'],
          'slack': ['slack'],
          'confluence': ['confluence'],
          'jira': ['jira'],
          'linear': ['linear'],
          'calendar': ['google-calendar', 'calendar'],
        }
        return includedSources.some((selected: string) => {
          const mapped = sourceMap[selected] || [selected]
          return mapped.some(m => source.includes(m.toLowerCase()))
        })
      })
    }
    
    // 2. Document type filter
    if (filters.type && filters.type !== 'all') {
      filtered = filtered.filter((r) => {
        const docType = (r as SearchResult & { document?: { doc_type?: string } }).document?.doc_type || r.type || 'document'
        return docType.toLowerCase() === filters.type?.toLowerCase()
      })
    }
    
    // 3. Time filter (based on document created_at)
    if (filters.time && filters.time !== 'anytime') {
      const now = new Date()
      let cutoffDate: Date
      
      switch (filters.time) {
        case 'today':
          cutoffDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          break
        case 'week':
          cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
        case 'month':
          cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          break
        case 'year':
          cutoffDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
          break
        default:
          cutoffDate = new Date(0) // All time
      }
      
      filtered = filtered.filter((r) => {
        const timestamp = r.timestamp
        if (!timestamp) return true // Include if no date
        
        try {
          const docDate = new Date(timestamp)
          return docDate >= cutoffDate
        } catch {
          return true // Include if date parsing fails
        }
      })
    }
    
    // 4. Person/Author filter
    if (filters.person && filters.person.trim()) {
      const personFilter = filters.person.trim()
      filtered = filtered.filter((r) => {
        const doc = (r as SearchResult & { document?: { author_id?: string; author_name?: string } }).document
        if (!doc) return false
        const authorId = doc.author_id || ''
        const authorName = (doc.author_name || '').toLowerCase()
        const personLower = personFilter.toLowerCase()
        return authorId === personFilter || authorName.includes(personLower)
      })
    }
    
    return filtered
  }, [sortedResults, selectedSources, excludedSources, filters.time, filters.type, filters.person])
  
  // Extract dynamic filters from results
  const dynamicFilters = React.useMemo(() => {
    const sourceCounts: Record<string, number> = {}
    const docTypeCounts: Record<string, number> = {}
    const sourceMap: Record<string, string> = {} // Map actual source names to filter IDs
    
    sortedResults.forEach((r) => {
      const source = r.source.toLowerCase()
      const docType = (r as SearchResult & { document?: { doc_type?: string } }).document?.doc_type || r.type || 'document'
      
      // Count sources - map actual source names to filter IDs
      let sourceId = ''
      if (source.includes('gmail')) sourceId = 'gmail'
      else if (source.includes('drive') || source.includes('google-drive')) sourceId = 'drive'
      else if (source.includes('notion')) sourceId = 'notion'
      else if (source.includes('github')) sourceId = 'github'
      else if (source.includes('slack')) sourceId = 'slack'
      else if (source.includes('confluence')) sourceId = 'confluence'
      else if (source.includes('jira')) sourceId = 'jira'
      else {
        // Use source as-is for unknown sources
        sourceId = source.replace(/\s+/g, '-').toLowerCase()
      }
      
      if (sourceId) {
        sourceCounts[sourceId] = (sourceCounts[sourceId] || 0) + 1
        sourceMap[source] = sourceId
      }
      
      // Count doc types
      const typeId = docType.toLowerCase()
      docTypeCounts[typeId] = (docTypeCounts[typeId] || 0) + 1
    })
    
    return { sourceCounts, docTypeCounts, sourceMap }
  }, [sortedResults])
  
  const { sourceCounts, docTypeCounts } = dynamicFilters

  const documents = filteredResults.filter((r) => r.type === "document") as unknown as DocumentResult[]
  const people = filteredResults.filter((r) => r.type === "person") as unknown as PersonResult[]
  const messages = filteredResults.filter((r) => r.type === "message")

  const hasResults = filteredResults.length > 0 || answer

  // Build dynamic source filters list based on actual results
  const dynamicSourceFilters = React.useMemo((): SourceFilter[] => {
    const sourceLogos: Record<string, string> = {
      confluence: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Atlassian_Confluence_2017_logo_%28cropped%29.svg/1200px-Atlassian_Confluence_2017_logo_%28cropped%29.svg.png",
      slack: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
      drive: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
      notion: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
      github: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
      jira: "https://cdn.worldvectorlogo.com/logos/jira-1.svg",
      gmail: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Gmail_icon_%282020%29.svg/1200px-Gmail_icon_%282020%29.svg.png",
    }
    
    const sourceNames: Record<string, string> = {
      gmail: 'Gmail',
      drive: 'Google Drive',
      notion: 'Notion',
      github: 'GitHub',
      slack: 'Slack',
      confluence: 'Confluence',
      jira: 'Jira',
    }
    
    // Build list from actual results
    const filters: SourceFilter[] = [
      { id: "all", name: "All Sources", count: filteredResults.length, checked: true }
    ]
    
    // Add sources that appear in results (only if count > 0)
    Object.entries(sourceCounts).forEach(([id, count]) => {
      // Only add sources with count > 0
      if (count > 0) {
        const filter: SourceFilter = {
          id,
          name: sourceNames[id] || id.charAt(0).toUpperCase() + id.slice(1),
          count,
          checked: false,
        }
        if (sourceLogos[id]) {
          filter.logo = sourceLogos[id]
        }
        filters.push(filter)
      }
    })
    
    return filters
  }, [sourceCounts, filteredResults.length])

  const rightSidebar = (
    <div className="p-4">
      <SourceFiltersSidebar
        sources={dynamicSourceFilters}
        selectedSources={selectedSources}
        onSourcesChange={setSelectedSources}
        totalResults={filteredResults.length}
        sourceCounts={sourceCounts}
        disabled={true}
      />
    </div>
  )

  return (
    <AppShell showHeader={false} rightSidebar={rightSidebar}>
      <div className="flex flex-col h-full overflow-hidden">
        <SearchHeader />
        
        <div className="shrink-0 bg-background border-b border-border px-6">
          <div className="py-4">
            <SearchBar
              defaultValue={urlQuery}
              onSearch={handleSearch}
            />
          </div>
          <div className="pb-3">
            <FiltersBar 
              filters={filters} 
              onFiltersChange={setFilters}
              dynamicTypeOptions={Object.entries(docTypeCounts).map(([type, count]) => ({
                value: type,
                label: type.charAt(0).toUpperCase() + type.slice(1),
                count
              }))}
              disabled={true}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0">
          <div className="px-6 py-6 space-y-6">
            {/* AI Answer Panel - Show at the top */}
            {(answer || isStreaming || searchSteps.length > 0) && (
              <AnswerPanel
                answer={answer}
                citations={citations}
                searchSteps={searchSteps}
                followUps={!isStreaming ? followUps : []}
                isStreaming={isStreaming}
                isSearchingSources={isSearchingSources}
                onToggleStep={toggleStepExpanded}
                onFollowUp={askFollowUp}
              />
            )}

            {isLoading && !answer && searchSteps.length === 0 && (
              <AnswerPanelSkeleton />
            )}

            {/* Sources (Documents) - Show below AI answer */}
            {documents.length > 0 && (
              <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {documents.map((doc, index) => (
                  <div
                    key={doc.id}
                    className="animate-in fade-in slide-in-from-bottom-2"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <DocumentCard
                    result={{
                      id: doc.id,
                      title: doc.title,
                      snippet: doc.snippet,
                      source: doc.source,
                      sourceIcon: (doc as DocumentResult & { sourceIcon?: string }).sourceIcon,
                      author: doc.author,
                      updatedAt: doc.updatedAt,
                      tags: doc.tags,
                        url: doc.url,
                      }}
                      onClick={() => {
                        if (doc.url) {
                          window.open(doc.url, '_blank')
                        }
                      }}
                    />
                  </div>
                ))}

                {documents.length > 2 && (
                  <Button variant="ghost" size="sm" className="text-muted-foreground animate-in fade-in">
                    <ChevronRight className="size-4 mr-1" />
                    Similar results ({documents.length - 2})
                  </Button>
                )}
              </div>
            )}

            {/* Messages - Show after documents */}
            {messages.length > 0 && (
              <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {messages.map((msg, index) => (
                  <div
                    key={msg.id}
                    className="animate-in fade-in slide-in-from-bottom-2"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <DocumentCard
                    result={{
                      id: msg.id,
                      title: msg.title,
                      snippet: msg.snippet,
                      source: msg.source,
                      sourceIcon: (msg as DocumentResult & { sourceIcon?: string }).sourceIcon,
                      author: msg.author,
                      updatedAt: msg.updatedAt,
                        url: msg.url,
                      }}
                      onClick={() => {
                        if (msg.url) {
                          window.open(msg.url, '_blank')
                        }
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* People - Show after messages */}
            {people.length > 0 && (
              <PeopleGroup
                title="People who write about this topic"
                people={people.map(p => ({
                  id: p.id,
                  name: p.title,
                  title: "snippet" in p ? String(p.snippet) : "",
                  location: "location" in p ? String(p.location) : undefined,
                  avatar: undefined,
                }))}
              />
            )}

            {!hasResults && !isLoading && !error && (
              <div className="text-center py-20 animate-in fade-in duration-500">
                <div className="size-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                  <Search className="size-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">
                  Search your knowledge base
                </h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Enter a query above to search across all your connected sources. 
                  Our AI will synthesize the results and provide you with a comprehensive answer.
                </p>
              </div>
            )}

            {error && (
              <div className="text-center py-20 animate-in fade-in duration-500">
                <div className="size-16 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                  <Search className="size-8 text-destructive" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">
                  Search Error
                </h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  {error}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <AppShell title="Search">
        <div className="flex items-center justify-center h-full">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </AppShell>
    }>
      <SearchPageContent />
    </Suspense>
  )
}
