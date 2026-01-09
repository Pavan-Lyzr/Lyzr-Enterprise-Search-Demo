"""
Main retrieval module - Pure RAG with hybrid search (BM25 + vector)
Simple, effective retrieval focused on:
- Query rewriting
- Metadata filtering
- Hybrid search (keyword + semantic)
- Strong chunking (handled in indexing)
"""
from typing import List, Dict, Any, Optional, Union
from datetime import datetime
from utils.db import get_database
from retrieval.bm25 import BM25, create_bm25_index
from retrieval.vector_search import vector_search_hybrid
from indexing.embeddings import get_embedding_service
from pymongo import ASCENDING, DESCENDING


CHUNKS_COLLECTION = "chunks"
DOCUMENTS_COLLECTION = "documents"


class SearchFilters:
    """Search filter parameters"""
    def __init__(
        self,
        org_id: Optional[str] = None,
        source: Optional[str] = None,
        sources: Optional[List[str]] = None,
        doc_type: Optional[str] = None,
        author_id: Optional[str] = None,
        connector_id: Optional[str] = None,
        start_date: Optional[Union[str, datetime]] = None,
        end_date: Optional[Union[str, datetime]] = None,
        min_score: float = 0.0
    ):
        self.org_id = org_id
        self.source = source  # Single source (for backward compatibility)
        self.sources = sources  # List of sources (for @ mention filtering)
        self.doc_type = doc_type
        self.author_id = author_id
        self.connector_id = connector_id
        # Convert datetime to ISO string if needed
        self.start_date = start_date.isoformat() if isinstance(start_date, datetime) else start_date
        self.end_date = end_date.isoformat() if isinstance(end_date, datetime) else end_date
        self.min_score = min_score


def build_chunk_query(filters: Optional[SearchFilters]) -> Dict[str, Any]:
    """Build MongoDB query for chunks based on filters"""
    query = {}
    
    if filters:
        if filters.org_id:
            query["org_id"] = filters.org_id
        # Handle multiple sources (from @ mentions) - use $in operator
        if filters.sources and len(filters.sources) > 0:
            query["source"] = {"$in": filters.sources}
        # Fallback to single source for backward compatibility
        elif filters.source:
            query["source"] = filters.source
        if filters.doc_type:
            query["doc_type"] = filters.doc_type
        if filters.author_id:
            query["author_id"] = filters.author_id
        if filters.connector_id:
            query["connector_id"] = filters.connector_id
        if filters.start_date or filters.end_date:
            date_query = {}
            if filters.start_date:
                # Convert ISO string to datetime if needed
                if isinstance(filters.start_date, str):
                    try:
                        date_query["$gte"] = datetime.fromisoformat(filters.start_date.replace('Z', '+00:00'))
                    except:
                        date_query["$gte"] = filters.start_date
                else:
                    date_query["$gte"] = filters.start_date
            if filters.end_date:
                # Convert ISO string to datetime if needed
                if isinstance(filters.end_date, str):
                    try:
                        date_query["$lte"] = datetime.fromisoformat(filters.end_date.replace('Z', '+00:00'))
                    except:
                        date_query["$lte"] = filters.end_date
                else:
                    date_query["$lte"] = filters.end_date
            if date_query:
                # Use document's created_at for time filtering (when document was ingested)
                # Chunks inherit created_at from their parent documents
                # This filters based on when the document was actually created/ingested
                query["created_at"] = date_query
    
    return query


def search(
    query: str,
    filters: Optional[SearchFilters] = None,
    top_k: int = 10,
    use_keyword: bool = True,
    use_semantic: bool = True,
    keyword_weight: float = 0.4,
    semantic_weight: float = 0.6,
    use_cache: bool = True
) -> List[Dict[str, Any]]:
    """
    Pure RAG search - hybrid keyword + semantic search with metadata filtering.
    
    Process:
    1. Query rewriting (extract search terms)
    2. Apply metadata filters
    3. Vector search for semantic candidates
    4. BM25 scoring for keyword matching
    5. Combine scores and return top results
    
    Args:
        query: Search query string
        filters: SearchFilters for metadata filtering
        top_k: Number of results to return
        use_keyword: Enable BM25 keyword search
        use_semantic: Enable vector semantic search
        keyword_weight: Weight for keyword score (0-1)
        semantic_weight: Weight for semantic score (0-1)
        use_cache: Whether to use query result cache
        
    Returns:
        List of search results with chunk content and document metadata
    """
    if not query or len(query.strip()) == 0:
        return []
    
    # Check cache
    if use_cache:
        from retrieval.cache import get_cached_results, cache_results
        filters_dict = None
        if filters:
            filters_dict = {
                "org_id": filters.org_id,
                "source": filters.source,
                "sources": filters.sources,
                "doc_type": filters.doc_type,
                "author_id": filters.author_id,
                "connector_id": filters.connector_id,
                "start_date": filters.start_date,
                "end_date": filters.end_date,
                "min_score": filters.min_score
            }
        
        cached_results = get_cached_results(query, filters_dict, top_k)
        if cached_results is not None:
            return cached_results
    
    # Query rewriting - extract search terms
    from retrieval.query_understanding import extract_search_terms
    search_terms = extract_search_terms(query)
    keyword_query = " ".join(search_terms) if search_terms else query
    query_lower = query.lower()  # Store for later use in title/channel matching
    
    # Normalize weights
    total_weight = keyword_weight + semantic_weight
    if total_weight > 0:
        keyword_weight = keyword_weight / total_weight
        semantic_weight = semantic_weight / total_weight
    
    db = get_database()
    chunks_collection = db[CHUNKS_COLLECTION]
    documents_collection = db[DOCUMENTS_COLLECTION]
    
    # Build metadata filter query
    chunk_query = build_chunk_query(filters)
    
    # Stage 1: Vector search for semantic candidates
    candidate_chunks = []
    semantic_scores = {}
    
    if use_semantic:
        try:
            embedding_service = get_embedding_service()
            query_embedding = embedding_service.embed_text(query)
            
            # Get semantic candidates using vector search
            vector_results = vector_search_hybrid(
                query_embedding=query_embedding,
                filters=chunk_query,
                top_k=200,  # Get more candidates for re-ranking
                use_atlas=True
            )
            
            # Extract chunks and scores
            for chunk, score in vector_results:
                chunk_id = str(chunk.get("_id", ""))
                candidate_chunks.append(chunk)
                semantic_scores[chunk_id] = max(0.0, score)
        except Exception as e:
            print(f"Error in semantic search: {e}")
            use_semantic = False
    
    # If no semantic candidates, get all chunks matching filters
    if not candidate_chunks and use_keyword:
        candidate_chunks = list(chunks_collection.find(chunk_query).limit(500))
    
    # Special case: Also search for channel names/titles that match the query
    # This ensures channels are found even if they're not in top semantic candidates
    if search_terms:
        # Normalize query for channel matching (remove #, replace - with space)
        query_normalized = query_lower.replace("#", "").replace("-", " ").strip()
        
        # Search for chunks where channel_name or title matches the query
        channel_match_query = {
            **chunk_query,
            "$or": [
                {"metadata.channel_name": {"$regex": query_normalized, "$options": "i"}},
                {"title": {"$regex": query_normalized, "$options": "i"}},
                {"metadata.channel_name": {"$regex": query_lower.replace("-", " "), "$options": "i"}},
                {"title": {"$regex": query_lower.replace("-", " "), "$options": "i"}},
            ]
        }
        
        channel_chunks = list(chunks_collection.find(channel_match_query).limit(50))
        
        # Add channel chunks that aren't already in candidates
        existing_chunk_ids = {str(chunk.get("_id", "")) for chunk in candidate_chunks}
        for chunk in channel_chunks:
            chunk_id = str(chunk.get("_id", ""))
            if chunk_id not in existing_chunk_ids:
                candidate_chunks.append(chunk)
                # Give them a base semantic score so they're considered
                semantic_scores[chunk_id] = 0.5  # Base score for channel matches
    
    if not candidate_chunks:
        return []
    
    # Stage 2: BM25 keyword scoring
    keyword_scores = {}
    if use_keyword:
        try:
            # Create BM25 index from candidate chunks
            texts = [chunk.get("content", "") for chunk in candidate_chunks]
            bm25 = create_bm25_index(texts)
            
            # Score all candidates
            bm25_scores = bm25.get_scores(keyword_query)
            for i, chunk in enumerate(candidate_chunks):
                chunk_id = str(chunk.get("_id", ""))
                keyword_scores[chunk_id] = max(0.0, bm25_scores[i])
        except Exception as e:
            print(f"Error in keyword search: {e}")
            use_keyword = False
    
    # Combine scores (search_terms and query_lower already extracted above)
    combined_scores = []
    for chunk in candidate_chunks:
        chunk_id = str(chunk.get("_id", ""))
        
        keyword_score = keyword_scores.get(chunk_id, 0.0) if use_keyword else 0.0
        semantic_score = semantic_scores.get(chunk_id, 0.0) if use_semantic else 0.0
        
        # Calculate combined score
        if use_keyword and use_semantic:
            combined_score = (keyword_score * keyword_weight) + (semantic_score * semantic_weight)
            match_type = "hybrid"
        elif use_keyword:
            combined_score = keyword_score
            match_type = "keyword"
        elif use_semantic:
            combined_score = semantic_score
            match_type = "semantic"
        else:
            combined_score = 1.0
            match_type = "none"
        
        # Boost for title/channel name matches (important for finding channels)
        title = chunk.get("title", "").lower()
        metadata = chunk.get("metadata", {})
        channel_name = ""
        if isinstance(metadata, dict):
            channel_name = metadata.get("channel_name", "").lower()
        
        # Normalize titles (remove # prefix for matching)
        title_normalized = title.replace("#", "").strip()
        channel_name_normalized = channel_name.replace("#", "").strip()
        query_normalized = query_lower.replace("#", "").replace("-", " ").strip()
        
        # Check if query matches title or channel name
        title_boost = 0.0
        if title:
            # Exact match in title (highest boost) - check both with and without #
            if (query_lower in title or title in query_lower or 
                query_normalized in title_normalized or title_normalized in query_normalized):
                title_boost = 0.6  # 60% boost for exact channel match
            # All search terms in title
            elif search_terms and all(term in title_normalized for term in search_terms):
                title_boost = 0.5  # 50% boost
            # Some terms in title
            elif search_terms and any(term in title_normalized for term in search_terms):
                title_boost = 0.3  # 30% boost
        
        if channel_name:
            # Exact match in channel name - check both with and without #
            if (query_lower in channel_name or channel_name in query_lower or
                query_normalized in channel_name_normalized or channel_name_normalized in query_normalized):
                title_boost = max(title_boost, 0.6)  # 60% boost for exact channel match
            # All search terms in channel name
            elif search_terms and all(term in channel_name_normalized for term in search_terms):
                title_boost = max(title_boost, 0.5)  # 50% boost
            # Some terms in channel name
            elif search_terms and any(term in channel_name_normalized for term in search_terms):
                title_boost = max(title_boost, 0.3)  # 30% boost
        
        # Apply title/channel boost
        if title_boost > 0:
            combined_score = combined_score * (1.0 + title_boost)
        
        # Apply minimum score filter
        if filters and combined_score < filters.min_score:
            continue
        
        combined_scores.append({
            "chunk": chunk,
            "score": combined_score,
            "keyword_score": keyword_score if use_keyword else None,
            "semantic_score": semantic_score if use_semantic else None,
            "match_type": match_type
        })
    
    # Sort by score (descending) and then by chunk_id for deterministic ordering
    # This ensures same queries return same results in same order
    combined_scores.sort(key=lambda x: (-x["score"], str(x["chunk"].get("_id", ""))))
    
    # Apply Voyage reranker for better relevance (if enabled)
    # Get top candidates for reranking (more than top_k to give reranker options)
    rerank_candidates = combined_scores[:min(100, len(combined_scores))]  # Voyage supports up to 1000, but we use 100 for speed
    
    try:
        from retrieval.reranker import rerank_results
        # Rerank using Voyage (only if we have candidates)
        if rerank_candidates:
            print(f"\n🔄 === VOYAGE RERANKER ===")
            print(f"Query: '{query}'")
            print(f"Candidates to rerank: {len(rerank_candidates)}")
            
            reranked = rerank_results(
                query=query,
                candidate_chunks=[r["chunk"] for r in rerank_candidates],
                model="rerank-2.5-lite",  # Use lite for speed, can upgrade to rerank-2.5 for better quality
                top_k=None,  # Return all reranked results (not just top_k), so we can match properly
                max_candidates=100
            )
            
            print(f"📊 Reranker returned {len(reranked)} results")
            
            # Map reranked results back to our score structure
            reranked_map = {}
            for chunk, rerank_score in reranked:
                chunk_id = str(chunk.get("_id", ""))
                reranked_map[chunk_id] = (chunk, rerank_score)
                print(f"  📝 Mapped chunk {chunk_id[:8]}... -> rerank_score={rerank_score:.4f}")
            
            print(f"📊 Mapped {len(reranked_map)} reranked results to chunks")
            print(f"📊 Total candidates: {len(rerank_candidates)}")
            
            # Combine reranker scores with original scores
            # Weight: 70% reranker score, 30% original hybrid score
            matched_count = 0
            unmatched_count = 0
            for result in rerank_candidates:
                chunk_id = str(result["chunk"].get("_id", ""))
                if chunk_id in reranked_map:
                    _, rerank_score = reranked_map[chunk_id]
                    # Combine scores: reranker is more important for final relevance
                    original_score = result["score"]
                    result["reranker_score"] = rerank_score
                    result["score"] = (rerank_score * 0.7) + (original_score * 0.3)
                    matched_count += 1
                    print(f"  ✅ Matched chunk {chunk_id[:8]}...: rerank={rerank_score:.4f}, original={original_score:.4f}, final={result['score']:.4f}")
                else:
                    result["reranker_score"] = None
                    unmatched_count += 1
                    print(f"  ⚠️  Unmatched chunk {chunk_id[:8]}... (not in reranked_map)")
            
            if unmatched_count > 0:
                print(f"⚠️  {unmatched_count} chunks not matched in reranker results")
            
            print(f"✅ Combined scores for {matched_count}/{len(rerank_candidates)} results")
            print(f"   Score formula: final = (reranker × 0.7) + (hybrid × 0.3)")
            print(f"=== END RERANKER ===\n")
            
            # Re-sort by new combined score
            rerank_candidates.sort(key=lambda x: (-x["score"], str(x["chunk"].get("_id", ""))))
        else:
            print("⚠️  No candidates to rerank")
    except Exception as e:
        print(f"❌ Reranker error: {e}")
        import traceback
        traceback.print_exc()
        print("⚠️  Continuing with original scores (no reranking)")
        # Continue with original scores if reranker fails
    
    top_results = rerank_candidates[:top_k]
    
    # Fetch parent documents and build results
    results = []
    document_cache = {}
    
    for result in top_results:
        chunk = result["chunk"]
        document_id = chunk.get("document_id")
        
        # Get parent document (with caching)
        if document_id not in document_cache:
            from bson import ObjectId
            doc_id = document_id
            if isinstance(document_id, str) and ObjectId.is_valid(document_id):
                try:
                    doc_id = ObjectId(document_id)
                except:
                    pass
            
            doc = documents_collection.find_one({"_id": doc_id})
            document_cache[document_id] = doc
        
        parent_doc = document_cache.get(document_id)
        
        # Build result
        search_result = {
            "chunk_id": str(chunk.get("_id", "")),
            "chunk_index": chunk.get("chunk_index", 0),
            "total_chunks": chunk.get("total_chunks", 1),
            "content": chunk.get("content", ""),
            "score": result["score"],
            "keyword_score": result["keyword_score"],
            "semantic_score": result["semantic_score"],
            "reranker_score": result.get("reranker_score"),
            "match_type": result["match_type"],
            "document": {
                "document_id": document_id,
                "title": chunk.get("title", "") or (parent_doc.get("title", "") if parent_doc else ""),
                "url": chunk.get("url", "") or (parent_doc.get("url", "") if parent_doc else ""),
                "source": chunk.get("source", ""),
                "doc_type": chunk.get("doc_type", ""),
                "author_name": chunk.get("author_name", ""),
                "author_email": chunk.get("author_email"),
                "created_at": chunk.get("created_at"),
                "updated_at": chunk.get("updated_at"),
                "metadata": chunk.get("metadata", {})
            } if parent_doc or chunk else None
        }
        
        results.append(search_result)
    
    # Cache results
    if use_cache:
        from retrieval.cache import cache_results
        filters_dict = None
        if filters:
            filters_dict = {
                "org_id": filters.org_id,
                "source": filters.source,
                "doc_type": filters.doc_type,
                "author_id": filters.author_id,
                "connector_id": filters.connector_id,
                "start_date": filters.start_date,
                "end_date": filters.end_date,
                "min_score": filters.min_score
            }
        cache_results(query, filters_dict, top_k, results)
    
    return results


def keyword_search(
    query: str,
    filters: Optional[SearchFilters] = None,
    top_k: int = 10,
    use_cache: bool = True
) -> List[Dict[str, Any]]:
    """Keyword-only search using BM25"""
    return search(
        query=query,
        filters=filters,
        top_k=top_k,
        use_keyword=True,
        use_semantic=False,
        keyword_weight=1.0,
        semantic_weight=0.0,
        use_cache=use_cache
    )


def semantic_search(
    query: str,
    filters: Optional[SearchFilters] = None,
    top_k: int = 10,
    use_cache: bool = True
) -> List[Dict[str, Any]]:
    """Semantic-only search using vector similarity"""
    return search(
        query=query,
        filters=filters,
        top_k=top_k,
        use_keyword=False,
        use_semantic=True,
        keyword_weight=0.0,
        semantic_weight=1.0,
        use_cache=use_cache
    )


def hybrid_search(
    query: str,
    filters: Optional[SearchFilters] = None,
    top_k: int = 10,
    keyword_weight: float = 0.4,
    semantic_weight: float = 0.6,
    use_cache: bool = True
) -> List[Dict[str, Any]]:
    """Hybrid search combining keyword and semantic"""
    return search(
        query=query,
        filters=filters,
        top_k=top_k,
        use_keyword=True,
        use_semantic=True,
        keyword_weight=keyword_weight,
        semantic_weight=semantic_weight,
        use_cache=use_cache
    )
