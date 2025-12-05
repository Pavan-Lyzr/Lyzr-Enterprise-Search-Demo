"use client"

import * as React from "react"
import { AppShell } from "@/components/layout/app-shell"
import { SearchBar } from "@/components/search/search-bar"
import { QuickSources } from "@/components/search/source-icons"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, Clock, FileText, Users } from "lucide-react"

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

const recentSearches = [
  { query: "Q4 revenue projections", time: "2 hours ago" },
  { query: "Engineering team OKRs", time: "Yesterday" },
  { query: "Product roadmap 2025", time: "2 days ago" },
]

const trendingTopics = [
  { topic: "Annual planning", count: 234 },
  { topic: "Performance reviews", count: 189 },
  { topic: "Budget allocation", count: 156 },
]

export default function HomePage() {
  const [mounted, setMounted] = React.useState(false)
  const [greeting, setGreeting] = React.useState("Welcome")
  
  React.useEffect(() => {
    setMounted(true)
    setGreeting(getGreeting())
  }, [])

  return (
    <AppShell showHeader={false}>
      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          <div className="w-full max-w-2xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-semibold text-foreground tracking-tight">
                {greeting}
              </h1>
              <p className="text-lg text-muted-foreground">
                Search across all your knowledge sources
              </p>
            </div>

            <SearchBar size="large" autoFocus />

            <QuickSources />
          </div>
        </div>

        <div className="border-t border-border bg-muted/30">
          <div className="max-w-5xl mx-auto px-6 py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="size-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-medium">Recent Searches</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {recentSearches.map((search, i) => (
                    <div 
                      key={i} 
                      className="group cursor-pointer"
                    >
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                        {search.query}
                      </p>
                      <p className="text-xs text-muted-foreground">{search.time}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="size-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-medium">Trending Topics</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {trendingTopics.map((item, i) => (
                    <div 
                      key={i} 
                      className="flex items-center justify-between group cursor-pointer"
                    >
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                        {item.topic}
                      </p>
                      <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                        {item.count} searches
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-medium">Quick Stats</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Connected sources</span>
                    <span className="text-sm font-semibold">8</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Indexed documents</span>
                    <span className="text-sm font-semibold">24,532</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Last sync</span>
                    <span className="text-sm font-semibold">5 min ago</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
