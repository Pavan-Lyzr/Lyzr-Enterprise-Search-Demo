"use client"

import * as React from "react"
import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { SearchBar } from "@/components/search/search-bar"
import { FiltersBar, FilterValue } from "@/components/search/filters-bar"
import { AnswerPanel, AnswerPanelSkeleton } from "@/components/search/answer-panel"
import { DocumentCard, PeopleGroup, DocumentResult, PersonResult } from "@/components/search/result-cards"
import { SourceFiltersSidebar } from "@/components/search/source-filters-sidebar"
import { useAgenticSearch } from "@/hooks/use-agentic-search"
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
  const initialQuery = searchParams.get("q") || ""
  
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
  } = useAgenticSearch()

  const [filters, setFilters] = React.useState<FilterValue>({})
  const [selectedSources, setSelectedSources] = React.useState<string[]>(["all"])
  const hasSearchedRef = React.useRef(false)

  React.useEffect(() => {
    if (initialQuery && !hasSearchedRef.current) {
      hasSearchedRef.current = true
      search(initialQuery)
    }
  }, [initialQuery, search])

  const handleSearch = (newQuery: string) => {
    search(newQuery)
  }

  const documents = results.filter((r) => r.type === "document") as unknown as DocumentResult[]
  const people = results.filter((r) => r.type === "person") as unknown as PersonResult[]
  const messages = results.filter((r) => r.type === "message")

  const hasResults = results.length > 0 || answer

  const rightSidebar = (
    <div className="p-4">
      <SourceFiltersSidebar
        selectedSources={selectedSources}
        onSourcesChange={setSelectedSources}
        totalResults={results.length > 0 ? 24000 : 0}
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
              defaultValue={initialQuery}
              onSearch={handleSearch}
            />
          </div>
          <div className="pb-3">
            <FiltersBar filters={filters} onFiltersChange={setFilters} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0">
          <div className="px-6 py-6 space-y-6">
            {isLoading && !answer && searchSteps.length === 0 && (
              <AnswerPanelSkeleton />
            )}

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

            {documents.length > 0 && (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    result={{
                      id: doc.id,
                      title: doc.title,
                      snippet: doc.snippet,
                      source: doc.source,
                      sourceIcon: (doc as DocumentResult & { sourceIcon?: string }).sourceIcon,
                      author: doc.author,
                      updatedAt: doc.updatedAt,
                      tags: doc.tags,
                    }}
                  />
                ))}

                {documents.length > 2 && (
                  <Button variant="ghost" size="sm" className="text-muted-foreground">
                    <ChevronRight className="size-4 mr-1" />
                    Similar results ({documents.length - 2})
                  </Button>
                )}
              </div>
            )}

            {messages.length > 0 && (
              <div className="space-y-3">
                {messages.map((msg) => (
                  <DocumentCard
                    key={msg.id}
                    result={{
                      id: msg.id,
                      title: msg.title,
                      snippet: msg.snippet,
                      source: msg.source,
                      sourceIcon: (msg as DocumentResult & { sourceIcon?: string }).sourceIcon,
                      author: msg.author,
                      updatedAt: msg.updatedAt,
                    }}
                  />
                ))}
              </div>
            )}

            {!hasResults && !isLoading && (
              <div className="text-center py-20">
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
