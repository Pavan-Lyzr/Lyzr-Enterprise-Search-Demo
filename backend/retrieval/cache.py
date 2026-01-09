"""
Query result caching for improved performance
Uses in-memory cache with TTL (can be extended to Redis)
"""
import hashlib
import json
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta


# In-memory cache
_result_cache: Dict[str, Dict[str, Any]] = {}
CACHE_TTL = timedelta(minutes=5)


def _generate_cache_key(query: str, filters: Optional[Dict[str, Any]] = None, top_k: int = 10) -> str:
    """Generate cache key from query and filters"""
    # Normalize query
    query_normalized = query.lower().strip()
    
    # Normalize filters
    filters_str = ""
    if filters:
        # Sort keys for consistent hashing
        filters_sorted = json.dumps(filters, sort_keys=True, default=str)
        filters_str = filters_sorted
    
    # Combine all parameters
    cache_string = f"{query_normalized}|{filters_str}|{top_k}"
    return hashlib.md5(cache_string.encode()).hexdigest()


def _is_cache_valid(cached_result: Dict[str, Any]) -> bool:
    """Check if cached result is still valid"""
    if "cached_at" not in cached_result:
        return False
    cached_at = datetime.fromisoformat(cached_result["cached_at"])
    return datetime.utcnow() - cached_at < CACHE_TTL


def get_cached_results(
    query: str,
    filters: Optional[Dict[str, Any]] = None,
    top_k: int = 10
) -> Optional[List[Dict[str, Any]]]:
    """
    Get cached search results if available and valid.
    
    Args:
        query: Search query
        filters: Search filters
        top_k: Number of results
        
    Returns:
        Cached results if available and valid, None otherwise
    """
    cache_key = _generate_cache_key(query, filters, top_k)
    
    if cache_key in _result_cache:
        cached = _result_cache[cache_key]
        if _is_cache_valid(cached):
            print(f"Cache hit for query: {query[:50]}...")
            return cached["results"]
        else:
            # Remove expired cache entry
            del _result_cache[cache_key]
    
    return None


def cache_results(
    query: str,
    results: List[Dict[str, Any]],
    filters: Optional[Dict[str, Any]] = None,
    top_k: int = 10
):
    """
    Cache search results.
    
    Args:
        query: Search query
        results: Search results to cache
        filters: Search filters
        top_k: Number of results
    """
    cache_key = _generate_cache_key(query, filters, top_k)
    
    _result_cache[cache_key] = {
        "results": results,
        "cached_at": datetime.utcnow().isoformat()
    }
    
    # Limit cache size (keep most recent 1000 entries)
    if len(_result_cache) > 1000:
        # Remove oldest entries (simple FIFO)
        oldest_key = min(
            _result_cache.keys(),
            key=lambda k: _result_cache[k].get("cached_at", "")
        )
        del _result_cache[oldest_key]


def clear_cache():
    """Clear all cached results"""
    global _result_cache
    _result_cache = {}


def get_cache_stats() -> Dict[str, Any]:
    """Get cache statistics"""
    valid_count = sum(
        1 for cached in _result_cache.values()
        if _is_cache_valid(cached)
    )
    
    return {
        "total_entries": len(_result_cache),
        "valid_entries": valid_count,
        "expired_entries": len(_result_cache) - valid_count,
        "cache_ttl_minutes": CACHE_TTL.total_seconds() / 60
    }

