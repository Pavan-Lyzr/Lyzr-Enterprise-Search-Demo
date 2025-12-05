"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { SearchBar } from "@/components/search/search-bar"
import { FiltersBar, FilterValue } from "@/components/search/filters-bar"
import { AnswerPanel, AnswerPanelSkeleton } from "@/components/search/answer-panel"
import { DocumentCard, PersonCard, MessageCard, PeopleGroup, DocumentResult, PersonResult, MessageResult } from "@/components/search/result-cards"
import { SourceFiltersSidebar } from "@/components/search/source-filters-sidebar"
import { FollowUps } from "@/components/search/follow-ups"
import { useAgenticSearch } from "@/hooks/use-agentic-search"
import { Home, Search, Users, Settings, Sparkles, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

function LeftNav() {
  return (
    <div className="w-14 shrink-0 border-r border-border bg-card flex flex-col items-center py-4 gap-2">
      <Link href="/" className="mb-4">
        <div className="size-8 rounded-lg bg-gradient-to-r from-[#603BFC] to-[#A94FA1] flex items-center justify-center">
          <Sparkles className="size-4 text-white" />
        </div>
      </Link>
      
      <Button variant="ghost" size="icon" className="size-10" asChild>
        <Link href="/">
          <Home className="size-5" />
        </Link>
      </Button>
      <Button variant="ghost" size="icon" className="size-10 bg-muted">
        <Search className="size-5" />
      </Button>
      <Button variant="ghost" size="icon" className="size-10">
        <Users className="size-5" />
      </Button>
      
      <div className="flex-1" />
      
      <Button variant="ghost" size="icon" className="size-10">
        <Settings className="size-5" />
      </Button>
    </div>
  )
}

export default function SearchPage() {
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get("q") || ""
  
  const {
    query,
    answer,
    citations,
    results,
    followUps,
    isStreaming,
    isLoading,
    search,
    askFollowUp,
  } = useAgenticSearch()

  const [filters, setFilters] = React.useState<FilterValue>({})
  const [selectedSources, setSelectedSources] = React.useState<string[]>(["all"])

  React.useEffect(() => {
    if (initialQuery && !query) {
      search(initialQuery)
    }
  }, [initialQuery, query, search])

  const handleSearch = (newQuery: string) => {
    search(newQuery)
  }

  const documents = results.filter((r) => r.type === "document") as unknown as DocumentResult[]
  const people = results.filter((r) => r.type === "person") as unknown as PersonResult[]
  const messages = results.filter((r) => r.type === "message")

  const hasResults = results.length > 0 || answer

  return (
    <div className="min-h-screen flex bg-background">
      <LeftNav />

      <div className="flex-1 flex">
        <main className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
            <div className="px-6 py-4">
              <SearchBar
                defaultValue={initialQuery}
                onSearch={handleSearch}
                className="max-w-3xl"
              />
            </div>
            <div className="px-6 pb-3">
              <FiltersBar filters={filters} onFiltersChange={setFilters} />
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            <div className="max-w-3xl px-6 py-6 space-y-6">
              {isLoading && !answer && (
                <AnswerPanelSkeleton />
              )}

              {(answer || isStreaming) && (
                <AnswerPanel
                  answer={answer}
                  citations={citations}
                  isStreaming={isStreaming}
                />
              )}

              {!isStreaming && followUps.length > 0 && (
                <FollowUps
                  suggestions={followUps}
                  onAsk={askFollowUp}
                />
              )}

              {people.length > 0 && (
                <PeopleGroup
                  title="People who write about this topic"
                  people={people.map(p => ({
                    id: p.id,
                    name: p.title,
                    title: (p as any).snippet || "",
                    location: (p as any).location,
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
        </main>

        <aside className="w-64 shrink-0 border-l border-border bg-card p-4 hidden lg:block">
          <SourceFiltersSidebar
            selectedSources={selectedSources}
            onSourcesChange={setSelectedSources}
            totalResults={results.length > 0 ? 24000 : 0}
          />
        </aside>
      </div>
    </div>
  )
}
