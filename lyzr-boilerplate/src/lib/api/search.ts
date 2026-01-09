/**
 * API client for search functionality
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface SearchFilters {
  org_id?: string;
  source?: string;
  doc_type?: string;
  author_id?: string;
  connector_id?: string;
  start_date?: string;
  end_date?: string;
  min_score?: number;
  time?: string; // "today", "week", "month", "year", "anytime"
}

export interface SearchRequest {
  q: string;
  org_id?: string;
  source?: string;
  doc_type?: string;
  author_id?: string;
  connector_id?: string;
  limit?: number;
  search_type?: 'keyword' | 'semantic' | 'hybrid';
  keyword_weight?: number;
  semantic_weight?: number;
  min_score?: number;
  time?: string; // "today", "week", "month", "year", "anytime"
  sources?: string[]; // Array of source IDs to filter by
  no_cache?: boolean; // Bypass cache for fresh results
}

export interface SearchResultChunk {
  chunk_id: string;
  chunk_index: number;
  total_chunks: number;
  content: string;
  score: number;
  keyword_score?: number | null;
  semantic_score?: number | null;
  match_type: 'keyword' | 'semantic' | 'hybrid';
  document: {
    document_id: string;
    title: string;
    url: string;
    source: string;
    doc_type: string;
    author_name: string;
    author_email?: string | null;
    created_at?: string;
    updated_at?: string;
    metadata?: Record<string, unknown>;
  } | null;
}

export interface AIAnswer {
  answer: string;
  citations: Array<{
    id: string;
    title: string;
    source: string;
    url?: string;
    author?: string;
    snippet: string;
  }>;
  confidence: number;
  model: string;
  sources_used: number;
  error?: string;
}

export interface SearchResponse {
  success: boolean;
  data: SearchResultChunk[];
  query: string;
  search_type: string;
  total: number;
  ai_answer?: AIAnswer;
  error?: string;
}

/**
 * Search documents using the retrieval API
 */
export async function searchDocuments(request: SearchRequest): Promise<SearchResponse> {
  const params = new URLSearchParams();
  params.append('q', request.q);
  
  // Only add timestamp if explicitly bypassing cache (for debugging)
  // This ensures same queries get cached results (deterministic behavior)
  if (request.no_cache) {
    params.append('_t', Date.now().toString());
  }
  
  if (request.org_id) params.append('org_id', request.org_id);
  
  // IMPORTANT: Filters are now handled client-side for optimistic rendering
  // Only add filters to URL if explicitly provided (for backward compatibility)
  // In the new flow, filters should NOT be sent - they're applied client-side
  // This allows instant filter changes without API calls
  
  // Handle source filtering - ONLY if explicitly provided (not for client-side filtering)
  if (request.sources && request.sources.length > 0 && !request.sources.includes('all')) {
    // Map source IDs to actual source names
    const sourceMap: Record<string, string> = {
      'gmail': 'gmail',
      'drive': 'google-drive',
      'notion': 'notion',
      'github': 'github',
      'slack': 'slack',
      'confluence': 'confluence',
      'jira': 'jira',
    };
    // Map all selected sources and send as comma-separated string
    const mappedSources = request.sources
      .map(s => sourceMap[s] || s)
      .filter(Boolean);
    if (mappedSources.length > 0) {
      params.append('sources', mappedSources.join(','));
    }
  } else if (request.source) {
    params.append('source', request.source);
  }
  
  // Only add other filters if explicitly provided
  if (request.doc_type) params.append('doc_type', request.doc_type);
  if (request.author_id) params.append('author_id', request.author_id);
  if (request.connector_id) params.append('connector_id', request.connector_id);
  if (request.limit) params.append('limit', request.limit.toString());
  if (request.search_type) params.append('search_type', request.search_type);
  if (request.keyword_weight !== undefined) params.append('keyword_weight', request.keyword_weight.toString());
  if (request.semantic_weight !== undefined) params.append('semantic_weight', request.semantic_weight.toString());
  if (request.min_score !== undefined) params.append('min_score', request.min_score.toString());
  if (request.time && request.time !== 'anytime') params.append('time', request.time);
  
  // Log the final URL to help debug (remove in production)
  if (process.env.NODE_ENV === 'development') {
    console.log('🌐 API Request URL:', `${API_BASE_URL}/api/documents/search?${params.toString()}`)
  }

  const response = await fetch(`${API_BASE_URL}/api/documents/search?${params.toString()}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Search failed' }));
    throw new Error(error.error || error.detail || 'Search failed');
  }

  return response.json();
}

