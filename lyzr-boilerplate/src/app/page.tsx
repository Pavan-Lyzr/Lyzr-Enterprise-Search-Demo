"use client"

import * as React from "react"
import { SearchBar } from "@/components/search/search-bar"
import { QuickSources } from "@/components/search/source-icons"

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

export default function HomePage() {
  const [mounted, setMounted] = React.useState(false)
  const [greeting, setGreeting] = React.useState("Welcome")
  
  React.useEffect(() => {
    setMounted(true)
    setGreeting(getGreeting())
  }, [])

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-3xl mx-auto">
          <div className="relative -mt-20">
            <div
              className="absolute inset-0 -top-32 -left-20 -right-20 rounded-[40px] bg-gradient-to-br from-[#4338ca] via-[#5b21b6] to-[#7c3aed] -z-10"
              style={{
                height: "calc(100% + 200px)",
              }}
            />

            <div className="relative z-10 pt-16 pb-20 px-8">
              <h1 className="text-4xl md:text-5xl font-semibold text-white mb-8 tracking-tight">
                {greeting}, <span className="opacity-90">User</span>
              </h1>

              <SearchBar size="large" autoFocus className="mb-10" />

              <QuickSources className="opacity-90" />
            </div>
          </div>
        </div>
      </div>

      <footer className="py-6 text-center text-sm text-muted-foreground">
        <p>Powered by Lyzr AI</p>
      </footer>
    </div>
  )
}
