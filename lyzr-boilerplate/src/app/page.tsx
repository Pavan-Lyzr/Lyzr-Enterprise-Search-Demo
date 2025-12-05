"use client"

import * as React from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { SearchBar } from "@/components/search/search-bar"
import { QuickSources } from "@/components/search/source-icons"
import { Card, CardContent } from "@/components/ui/card"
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
  { 
    id: "5",
    query: "Performance review templates", 
    type: "chat", 
    time: "Last week",
    source: "HR Docs",
    snippet: "Use the updated 360-degree feedback template for Q4 reviews..."
  },
  { 
    id: "6",
    query: "API documentation updates", 
    type: "search", 
    time: "Last week",
    source: "GitHub",
    snippet: "New endpoints added for user management and analytics..."
  },
]

function RecentSearchCard({ search }: { search: RecentSearch }) {
  return (
    <Link href={`/search?q=${encodeURIComponent(search.query)}&mode=${search.type}`}>
      <Card className="group hover:shadow-md hover:border-primary/30 transition-all cursor-pointer h-full">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className={cn(
              "size-9 rounded-lg flex items-center justify-center shrink-0",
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
              {search.snippet && (
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                  {search.snippet}
                </p>
              )}
              <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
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
            <ArrowRight className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

export default function HomePage() {
  const [mounted, setMounted] = React.useState(false)
  const [greeting, setGreeting] = React.useState("Welcome")
  
  React.useEffect(() => {
    setMounted(true)
    setGreeting(getGreeting())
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
                Search across all your knowledge sources
              </p>
            </div>

            <SearchBar size="large" autoFocus />

            <QuickSources showConnectionStatus={true} />
          </div>
        </div>

        <div className="border-t border-border bg-muted/30">
          <div className="max-w-6xl mx-auto px-6 py-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Continue where you left off</h2>
              <Link 
                href="/history" 
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                View all
                <ArrowRight className="size-3" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentSearches.map((search) => (
                <RecentSearchCard key={search.id} search={search} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
