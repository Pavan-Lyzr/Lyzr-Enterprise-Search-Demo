"""
Vector similarity search using cosine similarity and MongoDB Atlas Vector Search
"""
from typing import List, Dict, Any, Tuple, Optional
import numpy as np
from utils.db import get_database


def cosine_similarity(vec1: List[float], vec2: List[float]) -> float:
    """
    Calculate cosine similarity between two vectors.
    
    Args:
        vec1: First vector
        vec2: Second vector
        
    Returns:
        Cosine similarity score (0 to 1)
    """
    if len(vec1) != len(vec2):
        raise ValueError("Vectors must have same dimension")
    
    # Convert to numpy arrays for efficient computation
    v1 = np.array(vec1)
    v2 = np.array(vec2)
    
    # Calculate dot product and magnitudes
    dot_product = np.dot(v1, v2)
    magnitude1 = np.linalg.norm(v1)
    magnitude2 = np.linalg.norm(v2)
    
    if magnitude1 == 0 or magnitude2 == 0:
        return 0.0
    
    return float(dot_product / (magnitude1 * magnitude2))


def find_similar_chunks(
    query_embedding: List[float],
    chunks: List[Dict[str, Any]],
    top_k: int = 10,
    min_score: float = 0.0
) -> List[Tuple[Dict[str, Any], float]]:
    """
    Find chunks most similar to query embedding using cosine similarity.
    
    Args:
        query_embedding: Embedding vector for the query
        chunks: List of chunk dictionaries with "embedding" field
        top_k: Number of top results to return
        min_score: Minimum similarity score to include
        
    Returns:
        List of (chunk, score) tuples, sorted by score descending
    """
    results = []
    
    for chunk in chunks:
        chunk_embedding = chunk.get("embedding")
        if not chunk_embedding:
            continue
        
        try:
            score = cosine_similarity(query_embedding, chunk_embedding)
            if score >= min_score:
                results.append((chunk, score))
        except Exception as e:
            print(f"Error calculating similarity: {e}")
            continue
    
    # Sort by score descending
    results.sort(key=lambda x: x[1], reverse=True)
    
    return results[:top_k]


def vector_search_atlas(
    query_embedding: List[float],
    filters: Optional[Dict[str, Any]] = None,
    top_k: int = 200,
    index_name: str = "vector_index"
) -> List[Dict[str, Any]]:
    """
    Use MongoDB Atlas Vector Search for fast similarity search.
    
    This uses the $vectorSearch aggregation pipeline which is much faster
    than in-memory cosine similarity for large datasets.
    
    Args:
        query_embedding: Query embedding vector
        filters: Optional metadata filters (applied after vector search)
        top_k: Number of results to return
        index_name: Name of the vector search index
        
    Returns:
        List of chunk dictionaries with similarity scores
    """
    db = get_database()
    chunks_collection = db["chunks"]
    
    # Build the vector search aggregation pipeline
    pipeline = [
        {
            "$vectorSearch": {
                "index": index_name,
                "path": "embedding",
                "queryVector": query_embedding,
                "numCandidates": top_k * 2,  # Search more candidates for better results
                "limit": top_k
            }
        },
        {
            "$addFields": {
                "score": {"$meta": "vectorSearchScore"}
            }
        }
    ]
    
    # Apply metadata filters if provided
    if filters:
        match_stage = {"$match": filters}
        pipeline.append(match_stage)
    
    # Execute aggregation
    try:
        results = list(chunks_collection.aggregate(pipeline))
        return results
    except Exception as e:
        # Fallback to in-memory search if vector search index doesn't exist
        print(f"Vector search index not found, falling back to in-memory search: {e}")
        return []


def vector_search_hybrid(
    query_embedding: List[float],
    filters: Optional[Dict[str, Any]] = None,
    top_k: int = 200,
    use_atlas: bool = True
) -> List[Dict[str, Any]]:
    """
    Hybrid vector search that tries Atlas first, falls back to in-memory.
    
    Args:
        query_embedding: Query embedding vector
        filters: Optional metadata filters (already a MongoDB query dict)
        top_k: Number of results to return
        use_atlas: Whether to try MongoDB Atlas Vector Search first
        
    Returns:
        List of (chunk, score) tuples
    """
    if use_atlas:
        # Try Atlas vector search first
        results = vector_search_atlas(query_embedding, filters, top_k)
        if results:
            # Convert to (chunk, score) format
            return [(chunk, chunk.get("score", 0.0)) for chunk in results]
    
    # Fallback to in-memory search
    # This requires fetching chunks first (will be optimized with two-stage retrieval)
    db = get_database()
    chunks_collection = db["chunks"]
    
    # filters is already a MongoDB query dict, use it directly
    chunk_query = filters if filters else {}
    candidate_chunks = list(chunks_collection.find(chunk_query).limit(top_k * 3))
    
    if not candidate_chunks:
        return []
    
    # Use in-memory cosine similarity
    results = []
    for chunk in candidate_chunks:
        chunk_embedding = chunk.get("embedding")
        if chunk_embedding:
            from retrieval.vector_search import cosine_similarity
            score = cosine_similarity(query_embedding, chunk_embedding)
            results.append((chunk, score))
    
    # Sort by score and return top_k
    results.sort(key=lambda x: x[1], reverse=True)
    return results[:top_k]

