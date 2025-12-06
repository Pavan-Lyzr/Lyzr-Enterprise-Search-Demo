"use client"

import * as React from "react"

export interface Citation {
  id: string
  title: string
  source: string
  sourceIcon: string
  url?: string
  author?: string
  timestamp?: string
}

export interface SearchResult {
  id: string
  type: "document" | "person" | "message"
  title: string
  snippet: string
  source: string
  sourceIcon?: string
  author?: {
    name: string
    avatar?: string
  }
  updatedAt?: string
  url?: string
  tags?: string[]
  location?: string
  channel?: string
  reactions?: number
}

export interface FollowUpQuestion {
  id: string
  text: string
}

export interface SourceDocument {
  id: string
  title: string
  snippet: string
  author?: string
  timestamp?: string
  url?: string
}

export interface SourceSearchStep {
  id: string
  source: string
  sourceIcon: string
  status: "searching" | "found" | "done"
  message: string
  documentsFound?: number
  documents?: SourceDocument[]
  isExpanded?: boolean
}

export interface AgenticSearchState {
  query: string
  answer: string
  citations: Citation[]
  results: SearchResult[]
  followUps: FollowUpQuestion[]
  searchSteps: SourceSearchStep[]
  isStreaming: boolean
  isLoading: boolean
  isSearchingSources: boolean
  error: string | null
}

const sourceLogos: Record<string, string> = {
  Slack: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Slack_icon_2019.svg/2048px-Slack_icon_2019.svg.png",
  Confluence: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Atlassian_Confluence_2017_logo_%28cropped%29.svg/1200px-Atlassian_Confluence_2017_logo_%28cropped%29.svg.png",
  "Google Drive": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
  Notion: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
  GitHub: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
  Jira: "https://cdn.worldvectorlogo.com/logos/jira-1.svg",
}

const creditCalculatorAnswer = `Based on my search across your connected sources, here's what I found about the **credit calculator**:

## Timeline of Credit Calculator Development

**1. Initial Logic Shared by Siva**
@Siva first introduced the new credit calculation logic in a discussion about pricing updates. The formula accounts for usage tiers, enterprise discounts, and monthly commitments.

**2. Documentation in Notion**
The detailed logic was documented in the **[Credit Calculation Logic](notion://page)** page on Notion, including:
- Base credit rates per API call
- Volume discount tiers (10%, 20%, 30% for increasing usage)
- Enterprise custom pricing rules

**3. Spreadsheet by Manoj**
@Manoj created a practical implementation in **[Credit Calculator Spreadsheet](sheets://doc)** on Google Sheets. This allows the team to:
- Input usage projections
- Calculate estimated costs
- Compare different pricing tiers

**4. Implementation by Jeremy**
@Jeremy built the actual calculator tool and shared it in **#product-pricing** on Slack. The implementation includes a web interface for customers to estimate their costs.

**5. Current Work by Vidur**
Now @Vidur is working on integrating this calculator into the main product dashboard, with real-time credit usage tracking and projections.`

const creditCalculatorCitations: Citation[] = [
  { 
    id: "1", 
    title: "Credit pricing discussion", 
    source: "Slack", 
    sourceIcon: sourceLogos.Slack,
    author: "Siva",
    timestamp: "2 weeks ago",
    url: "#" 
  },
  { 
    id: "2", 
    title: "Credit Calculation Logic", 
    source: "Notion", 
    sourceIcon: sourceLogos.Notion,
    author: "Siva",
    timestamp: "2 weeks ago",
    url: "#" 
  },
  { 
    id: "3", 
    title: "Credit Calculator Spreadsheet", 
    source: "Google Drive", 
    sourceIcon: sourceLogos["Google Drive"],
    author: "Manoj",
    timestamp: "10 days ago",
    url: "#" 
  },
  { 
    id: "4", 
    title: "Calculator tool shared", 
    source: "Slack", 
    sourceIcon: sourceLogos.Slack,
    author: "Jeremy",
    timestamp: "5 days ago",
    url: "#" 
  },
  { 
    id: "5", 
    title: "Dashboard integration discussion", 
    source: "Slack", 
    sourceIcon: sourceLogos.Slack,
    author: "Vidur",
    timestamp: "2 days ago",
    url: "#" 
  },
]

const creditCalculatorResults: SearchResult[] = [
  {
    id: "1",
    type: "message",
    title: "Siva in #product-pricing",
    snippet: "Hey team, I've finalized the new credit calculation logic. The formula now includes tiered discounts based on usage volume and special rates for enterprise customers...",
    source: "Slack",
    sourceIcon: sourceLogos.Slack,
    author: { name: "Siva" },
    channel: "product-pricing",
    updatedAt: "2 weeks ago",
    reactions: 12,
  },
  {
    id: "2",
    type: "document",
    title: "Credit Calculation Logic",
    snippet: "This document outlines the credit calculation formula: Base Rate × Usage Units × (1 - Volume Discount). Volume discounts: 0-1000 units = 0%, 1001-5000 = 10%, 5001-10000 = 20%, 10000+ = 30%...",
    source: "Notion",
    sourceIcon: sourceLogos.Notion,
    author: { name: "Siva" },
    updatedAt: "2 weeks ago",
    tags: ["Pricing", "Credits"],
  },
  {
    id: "3",
    type: "document",
    title: "Credit Calculator Spreadsheet",
    snippet: "Interactive calculator for estimating credit costs. Enter your projected usage in column B, select your plan tier in column C, and see the calculated cost in column D...",
    source: "Google Drive",
    sourceIcon: sourceLogos["Google Drive"],
    author: { name: "Manoj" },
    updatedAt: "10 days ago",
    tags: ["Calculator", "Pricing"],
  },
  {
    id: "4",
    type: "message",
    title: "Jeremy in #product-pricing",
    snippet: "Built the calculator! Check it out here: [link]. It pulls the latest rates from our pricing API and shows real-time estimates. Let me know if you find any edge cases...",
    source: "Slack",
    sourceIcon: sourceLogos.Slack,
    author: { name: "Jeremy" },
    channel: "product-pricing",
    updatedAt: "5 days ago",
    reactions: 8,
  },
  {
    id: "5",
    type: "message",
    title: "Vidur in #product-pricing",
    snippet: "I'm now integrating Jeremy's calculator into the main dashboard. Planning to add real-time usage tracking and monthly projections. Should be ready by end of week...",
    source: "Slack",
    sourceIcon: sourceLogos.Slack,
    author: { name: "Vidur" },
    channel: "product-pricing",
    updatedAt: "2 days ago",
    reactions: 5,
  },
]

const creditCalculatorFollowUps: FollowUpQuestion[] = [
  { id: "1", text: "What are the exact discount tiers for enterprise customers?" },
  { id: "2", text: "Where can I find the credit calculator spreadsheet?" },
  { id: "3", text: "When will the dashboard integration be complete?" },
]

const searchStepsConfig: {
  source: string
  icon: string
  docs: SourceDocument[]
}[] = [
  { 
    source: "Slack", 
    icon: sourceLogos.Slack, 
    docs: [
      { id: "s1", title: "Credit pricing discussion", snippet: "Hey team, I've finalized the new credit calculation logic. The formula now includes tiered discounts based on usage volume...", author: "Siva", timestamp: "2 weeks ago" },
      { id: "s2", title: "Calculator tool announcement", snippet: "Built the calculator! Check it out here. It pulls the latest rates from our pricing API and shows real-time estimates...", author: "Jeremy", timestamp: "5 days ago" },
      { id: "s3", title: "Dashboard integration update", snippet: "I'm now integrating Jeremy's calculator into the main dashboard. Planning to add real-time usage tracking...", author: "Vidur", timestamp: "2 days ago" },
    ]
  },
  { 
    source: "Notion", 
    icon: sourceLogos.Notion, 
    docs: [
      { id: "n1", title: "Credit Calculation Logic", snippet: "This document outlines the credit calculation formula: Base Rate × Usage Units × (1 - Volume Discount). Volume discounts apply at different tiers...", author: "Siva", timestamp: "2 weeks ago" },
    ]
  },
  { 
    source: "Google Drive", 
    icon: sourceLogos["Google Drive"], 
    docs: [
      { id: "g1", title: "Credit Calculator Spreadsheet", snippet: "Interactive calculator for estimating credit costs. Enter your projected usage in column B, select your plan tier in column C...", author: "Manoj", timestamp: "10 days ago" },
    ]
  },
  { 
    source: "Confluence", 
    icon: sourceLogos.Confluence, 
    docs: []
  },
]

export function useAgenticSearch() {
  const [state, setState] = React.useState<AgenticSearchState>({
    query: "",
    answer: "",
    citations: [],
    results: [],
    followUps: [],
    searchSteps: [],
    isStreaming: false,
    isLoading: false,
    isSearchingSources: false,
    error: null,
  })

  const searchIdRef = React.useRef(0)

  const search = React.useCallback(async (query: string) => {
    if (!query.trim()) return
    
    const currentSearchId = ++searchIdRef.current

    setState({
      query,
      answer: "",
      citations: [],
      results: [],
      followUps: [],
      searchSteps: [],
      isStreaming: true,
      isLoading: true,
      isSearchingSources: true,
      error: null,
    })

    const steps: SourceSearchStep[] = []

    for (let i = 0; i < searchStepsConfig.length; i++) {
      if (searchIdRef.current !== currentSearchId) return
      
      const config = searchStepsConfig[i]
      
      const newStep: SourceSearchStep = {
        id: `search-${currentSearchId}-step-${i}`,
        source: config.source,
        sourceIcon: config.icon,
        status: "searching",
        message: `Searching ${config.source}...`,
        documents: [],
        isExpanded: true,
      }
      
      steps.push(newStep)
      setState((prev) => ({
        ...prev,
        searchSteps: [...steps],
      }))

      await new Promise((resolve) => setTimeout(resolve, 1200 + Math.random() * 600))
      if (searchIdRef.current !== currentSearchId) return

      for (let j = 0; j < config.docs.length; j++) {
        steps[i] = {
          ...steps[i],
          documents: config.docs.slice(0, j + 1),
        }
        
        setState((prev) => ({
          ...prev,
          searchSteps: [...steps],
        }))

        await new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 500))
        if (searchIdRef.current !== currentSearchId) return
      }

      await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 500))
      if (searchIdRef.current !== currentSearchId) return

      steps[i] = {
        ...steps[i],
        status: config.docs.length > 0 ? "found" : "done",
        message: config.docs.length > 0 
          ? `${config.docs.length} result${config.docs.length === 1 ? '' : 's'}`
          : "No results",
        documentsFound: config.docs.length,
        isExpanded: false,
      }
      
      setState((prev) => ({
        ...prev,
        searchSteps: [...steps],
      }))

      await new Promise((resolve) => setTimeout(resolve, 300))
      if (searchIdRef.current !== currentSearchId) return
    }

    setState((prev) => ({
      ...prev,
      isSearchingSources: false,
      results: creditCalculatorResults,
      isLoading: false,
    }))

    await new Promise((resolve) => setTimeout(resolve, 800))

    let currentAnswer = ""
    const words = creditCalculatorAnswer.split(" ")
    
    for (let i = 0; i < words.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 35 + Math.random() * 20))
      currentAnswer += (i > 0 ? " " : "") + words[i]
      setState((prev) => ({
        ...prev,
        answer: currentAnswer,
      }))
    }

    setState((prev) => ({
      ...prev,
      citations: creditCalculatorCitations,
      followUps: creditCalculatorFollowUps,
      isStreaming: false,
    }))
  }, [])

  const toggleStepExpanded = React.useCallback((stepId: string) => {
    setState((prev) => ({
      ...prev,
      searchSteps: prev.searchSteps.map((s) =>
        s.id === stepId ? { ...s, isExpanded: !s.isExpanded } : s
      ),
    }))
  }, [])

  const askFollowUp = React.useCallback(async (question: string) => {
    await search(question)
  }, [search])

  const reset = React.useCallback(() => {
    searchIdRef.current++
    setState({
      query: "",
      answer: "",
      citations: [],
      results: [],
      followUps: [],
      searchSteps: [],
      isStreaming: false,
      isLoading: false,
      isSearchingSources: false,
      error: null,
    })
  }, [])

  return {
    ...state,
    search,
    toggleStepExpanded,
    askFollowUp,
    reset,
  }
}
