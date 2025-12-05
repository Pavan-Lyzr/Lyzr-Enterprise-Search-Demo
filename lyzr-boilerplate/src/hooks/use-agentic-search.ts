"use client"

import * as React from "react"

export interface Citation {
  id: string
  title: string
  source: string
  url?: string
}

export interface SearchResult {
  id: string
  type: "document" | "person" | "message"
  title: string
  snippet: string
  source: string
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

export interface AgenticSearchState {
  query: string
  answer: string
  citations: Citation[]
  results: SearchResult[]
  followUps: FollowUpQuestion[]
  isStreaming: boolean
  isLoading: boolean
  error: string | null
}

const mockAnswer = `Based on the company documentation and recent communications, here's what I found:

**Company Vision 2023** outlines the strategic direction focusing on sustainable and innovative mobility solutions. The vision emphasizes leveraging cutting-edge technologies and design to create cars that are not only beautiful and efficient, but also intelligent, intuitive, and connected.

Key highlights include:
- **Product Excellence**: Delivering the most intelligent car software with state-of-the-art safety features
- **Customer Experience**: Providing the best customer experience to end users
- **Innovation Focus**: Using AI to enable driverless technology and advanced automation

The vision was recently updated by Tim Scanlan and has been discussed extensively in the #company-plans channel.`

const mockCitations: Citation[] = [
  { id: "1", title: "Company Vision 2023", source: "Confluence", url: "#" },
  { id: "2", title: "Product Vision 2023", source: "Confluence", url: "#" },
  { id: "3", title: "Acme Product Strategy", source: "Google Docs", url: "#" },
]

const mockResults: SearchResult[] = [
  {
    id: "1",
    type: "document",
    title: "Company Vision 2023",
    snippet: "2023 Acme Company Vision ... our company vision is to lead the way in sustainable and innovative mobility solutions, leveraging cutting-edge technologies and design to create cars that are not only beautiful and efficient, but also intelligent, intuitive, and connected.",
    source: "Confluence",
    author: { name: "Tim Scanlan" },
    updatedAt: "2hrs ago",
    tags: ["Company"],
  },
  {
    id: "2",
    type: "document",
    title: "Product Vision 2023",
    snippet: "2023 Acme Product Vision ... Acme will deliver the most intelligent car software... our company provides the best customer experience to our end users, with state-of-the-art safety features like automatic emergency braking ... We use AI to enable driverless tech...",
    source: "Confluence",
    author: { name: "Tim Scanlan" },
    updatedAt: "4d ago",
    tags: ["Company"],
  },
  {
    id: "3",
    type: "message",
    title: "Tony · #company-plans",
    snippet: "Thanks for the all the input and discussion for the company vision for this year! We've folded in your feedback and are planning to move forward with our strategy. You'll see our vision in...",
    source: "Slack",
    author: { name: "Tony" },
    channel: "company-plans",
    updatedAt: "20min ago",
    reactions: 3,
  },
  {
    id: "4",
    type: "document",
    title: "Acme Product Strategy",
    snippet: "2023 Acme Product Strategy ...our product strategy is to map out how we'll achieve our company vision through innovative product development and market positioning...",
    source: "Google Docs",
    author: { name: "Tim Scanlan" },
    updatedAt: "30m ago",
    tags: ["Company"],
  },
]

const mockPeople: SearchResult[] = [
  {
    id: "p1",
    type: "person",
    title: "Tim Scanlan",
    snippet: "CEO",
    source: "Directory",
    location: "Sydney",
  },
  {
    id: "p2",
    type: "person",
    title: "Akshay Goplan",
    snippet: "VP of Product",
    source: "Directory",
    location: "San Francisco",
  },
]

const mockFollowUps: FollowUpQuestion[] = [
  { id: "1", text: "What are the major learnings from Q1 that will influence future product development?" },
  { id: "2", text: "What are the key improvements in the search functionality for Q1?" },
  { id: "3", text: "What new features have been added to the AI Assistant in Q1?" },
]

export function useAgenticSearch() {
  const [state, setState] = React.useState<AgenticSearchState>({
    query: "",
    answer: "",
    citations: [],
    results: [],
    followUps: [],
    isStreaming: false,
    isLoading: false,
    error: null,
  })

  const search = React.useCallback(async (query: string) => {
    if (!query.trim()) return

    setState((prev) => ({
      ...prev,
      query,
      answer: "",
      citations: [],
      results: [],
      followUps: [],
      isStreaming: true,
      isLoading: true,
      error: null,
    }))

    await new Promise((resolve) => setTimeout(resolve, 500))

    setState((prev) => ({
      ...prev,
      results: [...mockResults, ...mockPeople],
      isLoading: false,
    }))

    let currentAnswer = ""
    const words = mockAnswer.split(" ")
    
    for (let i = 0; i < words.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 30))
      currentAnswer += (i > 0 ? " " : "") + words[i]
      setState((prev) => ({
        ...prev,
        answer: currentAnswer,
      }))
    }

    setState((prev) => ({
      ...prev,
      citations: mockCitations,
      followUps: mockFollowUps,
      isStreaming: false,
    }))
  }, [])

  const askFollowUp = React.useCallback(async (question: string) => {
    await search(question)
  }, [search])

  const reset = React.useCallback(() => {
    setState({
      query: "",
      answer: "",
      citations: [],
      results: [],
      followUps: [],
      isStreaming: false,
      isLoading: false,
      error: null,
    })
  }, [])

  return {
    ...state,
    search,
    askFollowUp,
    reset,
  }
}
