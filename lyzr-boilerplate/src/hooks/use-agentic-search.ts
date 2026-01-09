"use client"

import * as React from "react"
import { searchDocuments, type SearchResultChunk } from "@/lib/api/search"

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
  timestamp?: string // Raw timestamp for sorting (ISO string)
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
  "google-drive": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png",
  "google-calendar": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Google_Calendar_icon_%282020%29.svg/1024px-Google_Calendar_icon_%282020%29.svg.png",
  "gmail": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Gmail_icon_%282020%29.svg/2560px-Gmail_icon_%282020%29.svg.png",
  Notion: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
  notion: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/2048px-Notion-logo.svg.png",
  GitHub: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
  github: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/1024px-Octicons-mark-github.svg.png",
  Jira: "https://cdn.worldvectorlogo.com/logos/jira-1.svg",
}

// Helper to get source display name
function getSourceDisplayName(source: string): string {
  const displayNames: Record<string, string> = {
    'google-drive': 'Google Drive',
    'google-calendar': 'Google Calendar',
    'gmail': 'Gmail',
    'notion': 'Notion',
    'github': 'GitHub',
  };
  return displayNames[source] || source.charAt(0).toUpperCase() + source.slice(1);
}

// Helper to format date
function formatDate(dateString?: string | null): string {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  } catch {
    return '';
  }
}

// Transform API chunk result to UI SearchResult
function transformChunkToSearchResult(chunk: SearchResultChunk, index: number): SearchResult {
  const source = chunk.document?.source || 'unknown';
  const sourceDisplay = getSourceDisplayName(source);
  
  return {
    id: chunk.chunk_id,
    type: chunk.document?.doc_type === 'message' ? 'message' : 'document',
    title: chunk.document?.title || 'Untitled',
    snippet: chunk.content,
    source: sourceDisplay,
    sourceIcon: sourceLogos[source] || sourceLogos[sourceDisplay],
    author: chunk.document?.author_name ? {
      name: chunk.document.author_name,
    } : undefined,
    updatedAt: formatDate(chunk.document?.updated_at || chunk.document?.created_at),
    timestamp: chunk.document?.updated_at || chunk.document?.created_at || undefined, // Preserve raw timestamp for sorting
    url: chunk.document?.url,
    tags: chunk.document?.metadata?.tags ? 
      (Array.isArray(chunk.document.metadata.tags) ? chunk.document.metadata.tags : []) :
      undefined,
  };
}

export interface SearchFilters {
  sources?: string[];
  time?: string;
  doc_type?: string;
  author_id?: string;
  person?: string; // Alias for author_id for UI consistency
}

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
  const currentFiltersRef = React.useRef<SearchFilters>({})

  const search = React.useCallback(async (query: string, filters?: SearchFilters) => {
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

    try {
      // Store current filters (for potential future use)
      if (filters) {
        currentFiltersRef.current = filters
      }
      
      // Build search request - include sources if provided (from @ mentions)
      // Other filters (time, doc_type, person) are still applied client-side for optimistic rendering
      const searchRequest: {
        q: string
        search_type: 'hybrid'
        limit: number
        org_id: string
        sources?: string[]
      } = {
        q: query,
        search_type: 'hybrid',
        limit: 100, // Fetch more results to allow client-side filtering
        org_id: process.env.NEXT_PUBLIC_DEFAULT_ORG_ID || '69559ecc727bfa2037c1d9ec', // Default org_id - should come from auth in production
      }
      
      // If sources are provided (from @ mentions), send them to backend for server-side filtering
      if (filters?.sources && filters.sources.length > 0 && !filters.sources.includes('all')) {
        searchRequest.sources = filters.sources
      }
      
      const response = await searchDocuments(searchRequest)

      if (searchIdRef.current !== currentSearchId) return

      // Transform API results to UI format - results are already sorted by relevance from backend
      const transformedResults = response.data.map((chunk, idx) => 
        transformChunkToSearchResult(chunk, idx)
      )

      // Use AI-generated answer if available, otherwise create citations from results
      let citations: Citation[] = []
      let aiAnswerText = ''
      
      if (response.ai_answer) {
        // Use AI-generated answer
        aiAnswerText = response.ai_answer.answer
        
        // Convert AI citations to UI format
        citations = response.ai_answer.citations.map((citation) => ({
          id: citation.id,
          title: citation.title,
          source: citation.source,
          sourceIcon: sourceLogos[citation.source.toLowerCase()] || sourceLogos[getSourceDisplayName(citation.source)] || '',
          author: citation.author,
          timestamp: '',
          url: citation.url,
        }))
      } else {
        // Fallback: create citations from results
        citations = transformedResults.slice(0, 5).map((result) => ({
          id: result.id,
          title: result.title,
          source: result.source,
          sourceIcon: result.sourceIcon || '',
          author: result.author?.name,
          timestamp: result.updatedAt,
          url: result.url,
        }))
      }

      // Show all results immediately - no source-by-source grouping
      setState((prev) => ({
        ...prev,
        isSearchingSources: false,
        results: transformedResults,
        citations,
        isLoading: false,
        searchSteps: [], // Clear search steps - we're showing all results together
      }))

      // Stream the AI answer with animation
      await new Promise((resolve) => setTimeout(resolve, 300))
      if (searchIdRef.current !== currentSearchId) return

      // If we have an AI answer, stream it; otherwise create a simple answer
      if (aiAnswerText) {
        const words = aiAnswerText.split(' ')
        let answerText = ''
        
        for (let i = 0; i < words.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 10))
          if (searchIdRef.current !== currentSearchId) return
          
          answerText += (i > 0 ? ' ' : '') + words[i]
          setState((prev) => ({
            ...prev,
            answer: answerText,
          }))
        }
      } else {
        // Fallback answer
        const topResults = transformedResults.slice(0, 3)
        let currentAnswer = `I found ${response.total} result${response.total === 1 ? '' : 's'} for "${query}". `
        
        if (topResults.length > 0) {
          currentAnswer += `Here are the most relevant:\n\n`
          
          topResults.forEach((result, idx) => {
            currentAnswer += `**${idx + 1}. ${result.title}**\n`
            currentAnswer += `${result.snippet.substring(0, 200)}${result.snippet.length > 200 ? '...' : ''}\n\n`
          })
        }

        // Stream the answer with animation
        const words = currentAnswer.split(' ')
        let answerText = ''
        
        for (let i = 0; i < words.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, 30 + Math.random() * 15))
          if (searchIdRef.current !== currentSearchId) return
          
          answerText += (i > 0 ? ' ' : '') + words[i]
          setState((prev) => ({
            ...prev,
            answer: answerText,
          }))
        }
      }

      // Generate follow-up questions
      const followUps: FollowUpQuestion[] = [
        { id: '1', text: `Tell me more about ${query}` },
        { id: '2', text: `What are the key points from these results?` },
        { id: '3', text: `Show me related documents` },
      ]

      setState((prev) => ({
        ...prev,
        followUps,
        isStreaming: false,
      }))
    } catch (error) {
      if (searchIdRef.current !== currentSearchId) return
      
      const errorMessage = error instanceof Error ? error.message : 'Search failed'
      setState((prev) => ({
        ...prev,
        error: errorMessage,
        isLoading: false,
        isSearchingSources: false,
        isStreaming: false,
      }))
    }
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
    query: state.query, // Expose query for filter re-searches
    search,
    toggleStepExpanded,
    askFollowUp,
    reset,
  }
}
