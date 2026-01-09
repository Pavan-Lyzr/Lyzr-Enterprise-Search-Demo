"""
Voyage reranker integration for improved relevance ranking
"""
import os
from typing import List, Dict, Any, Optional, Tuple
from dotenv import load_dotenv

load_dotenv()


def get_reranker():
    """Get Voyage reranker client"""
    try:
        import voyageai
        api_key = os.getenv("VOYAGE_API_KEY")
        if not api_key:
            print("⚠️  VOYAGE_API_KEY not set. Reranker will be disabled.")
            return None
        print(f"✅ Voyage reranker initialized with API key (length: {len(api_key)})")
        return voyageai.Client(api_key=api_key)
    except ImportError:
        print("⚠️  voyageai package not installed. Install with: pip install voyageai")
        return None
    except Exception as e:
        print(f"❌ Error initializing Voyage reranker: {e}")
        import traceback
        traceback.print_exc()
        return None


def rerank_results(
    query: str,
    candidate_chunks: List[Dict[str, Any]],
    model: str = "rerank-2.5-lite",
    top_k: Optional[int] = None,
    max_candidates: int = 100
) -> List[Tuple[Dict[str, Any], float]]:
    """
    Rerank candidate chunks using Voyage reranker.
    
    Args:
        query: Search query
        candidate_chunks: List of candidate chunk dictionaries
        model: Voyage reranker model (rerank-2.5, rerank-2.5-lite, rerank-2, etc.)
        top_k: Number of top results to return (None = all)
        max_candidates: Maximum number of candidates to rerank (Voyage limit is 1000)
        
    Returns:
        List of tuples (chunk, reranker_score) sorted by relevance score (descending)
    """
    reranker = get_reranker()
    if not reranker:
        print("⚠️  Voyage reranker not available. Using fallback scores.")
        return [(chunk, 1.0) for chunk in candidate_chunks[:top_k or len(candidate_chunks)]]
    
    # Limit candidates to max_candidates (Voyage supports up to 1000)
    candidates_to_rerank = candidate_chunks[:max_candidates]
    
    if not candidates_to_rerank:
        print("⚠️  No candidates to rerank.")
        return []
    
    print(f"🔄 Preparing to rerank {len(candidates_to_rerank)} candidates for query: '{query[:50]}...'")
    
    # Extract document texts for reranking
    documents = []
    chunk_indices = []  # Track which chunk index each document corresponds to
    
    for i, chunk in enumerate(candidates_to_rerank):
        # Use chunk content as document text
        content = chunk.get("content", "")
        if content:
            # Truncate if too long (Voyage has token limits)
            # For rerank-2.5-lite: max 8K tokens per query+doc pair
            # Roughly 32K chars = ~8K tokens, so truncate to 30K chars to be safe
            original_len = len(content)
            if len(content) > 30000:
                content = content[:30000] + "..."
                print(f"  📝 Chunk {i}: truncated from {original_len} to {len(content)} chars")
            
            documents.append(content)
            chunk_indices.append(i)
    
    if not documents:
        print("⚠️  No documents extracted for reranking.")
        return []
    
    print(f"📊 Extracted {len(documents)} documents for reranking (model: {model})")
    
    try:
        # Call Voyage reranker
        print(f"🔄 Calling Voyage reranker API...")
        reranking = reranker.rerank(
            query=query,
            documents=documents,
            model=model,
            top_k=top_k,
            truncation=True  # Truncate if needed
        )
        
        print(f"✅ Voyage reranker returned {len(reranking.results)} results")
        
        # Map reranked results back to chunks using index
        reranked_results = []
        reranked_indices = set()
        
        for result in reranking.results:
            # result.index is the index in the documents list
            chunk_index = result.index
            if chunk_index < len(candidates_to_rerank):
                chunk = candidates_to_rerank[chunk_index]
                reranked_results.append((chunk, result.relevance_score))
                reranked_indices.add(chunk_index)
                print(f"  📈 Chunk {chunk_index}: relevance_score={result.relevance_score:.4f}")
        
        # If top_k was specified but we got fewer results, add remaining chunks with score 0
        if top_k and len(reranked_results) < top_k:
            print(f"⚠️  Only got {len(reranked_results)} results, expected {top_k}")
            for i, chunk in enumerate(candidates_to_rerank):
                if i not in reranked_indices and len(reranked_results) < top_k:
                    reranked_results.append((chunk, 0.0))
        
        print(f"✅ Returning {len(reranked_results)} reranked results")
        return reranked_results
        
    except Exception as e:
        print(f"❌ Error in Voyage reranking: {e}")
        import traceback
        traceback.print_exc()
        # Fallback: return original chunks with score 1.0
        print("⚠️  Falling back to original scores (1.0)")
        return [(chunk, 1.0) for chunk in candidates_to_rerank[:top_k or len(candidates_to_rerank)]]

