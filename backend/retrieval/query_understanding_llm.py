"""
LLM-based query understanding for better search optimization
Uses OpenAI to analyze queries and determine optimal search strategy
"""
import os
import hashlib
import json
from typing import Dict, Any, Optional
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

# In-memory cache for query understanding results
_query_cache: Dict[str, Dict[str, Any]] = {}
CACHE_TTL = timedelta(hours=1)


def _get_cache_key(query: str) -> str:
    """Generate cache key from query"""
    return hashlib.md5(query.lower().strip().encode()).hexdigest()


def _is_cache_valid(cached_result: Dict[str, Any]) -> bool:
    """Check if cached result is still valid"""
    if "cached_at" not in cached_result:
        return False
    cached_at = datetime.fromisoformat(cached_result["cached_at"])
    return datetime.utcnow() - cached_at < CACHE_TTL


def _get_database_context() -> Dict[str, Any]:
    """Get context about what's in the database to help query understanding"""
    try:
        from utils.db import get_database
        db = get_database()
        
        # Get available sources
        sources = db.documents.distinct("source")
        
        # Get available document types
        doc_types = db.documents.distinct("doc_type")
        
        # Get sample of recent document titles (for understanding content)
        recent_docs = list(db.documents.find(
            {},
            {"title": 1, "source": 1, "doc_type": 1}
        ).sort("created_at", -1).limit(20))
        
        return {
            "available_sources": sources,
            "available_doc_types": doc_types,
            "sample_documents": [
                {"title": doc.get("title", ""), "source": doc.get("source", ""), "doc_type": doc.get("doc_type", "")}
                for doc in recent_docs
            ]
        }
    except Exception as e:
        print(f"Error getting database context: {e}")
        return {
            "available_sources": [],
            "available_doc_types": [],
            "sample_documents": []
        }


def analyze_query_with_llm(query: str, use_cache: bool = True) -> Dict[str, Any]:
    """
    Analyze query using LLM to determine optimal search strategy.
    
    Uses GPT-4o-mini for fast, cost-effective query understanding.
    
    Args:
        query: User's search query
        use_cache: Whether to use cached results
        
    Returns:
        Dictionary with:
        - intent: "informational" | "navigational" | "transactional"
        - query_type: "conceptual" | "factual" | "mixed"
        - entities: List of extracted entities (people, dates, topics, etc.)
        - suggested_filters: Dict of suggested metadata filters
        - search_strategy: Dict with keyword_weight, semantic_weight, top_k
        - should_boost_semantic: bool
        - confidence: float (0-1)
    """
    # Check cache first
    cache_key = _get_cache_key(query)
    if use_cache and cache_key in _query_cache:
        cached = _query_cache[cache_key]
        if _is_cache_valid(cached):
            return cached["result"]
    
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        # Fallback to rule-based if no API key
        from retrieval.query_understanding import analyze_query
        return analyze_query(query)
    
    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)
    except ImportError:
        # Fallback to rule-based if OpenAI not available
        from retrieval.query_understanding import analyze_query
        return analyze_query(query)
    
    # Get database context to inform query understanding
    db_context = _get_database_context()
    
    # Create prompt for query analysis
    system_prompt = """You are an expert at analyzing search queries to optimize information retrieval from an enterprise knowledge base.

Your task is to:
1. Understand what the user is looking for based on their query
2. Determine the best search strategy (keyword vs semantic) based on the query type
3. Extract key entities and terms that should be searched for in the database
4. Suggest filters based on available sources and document types

IMPORTANT: 
- Focus on understanding what to search for in the database, not general knowledge
- Extract specific terms, entities, and concepts that exist in the knowledge base
- Suggest search parameters that will retrieve the most relevant documents

Respond with a JSON object containing your analysis."""

    # Build context string
    context_str = ""
    if db_context.get("available_sources"):
        context_str += f"\nAvailable data sources in the knowledge base: {', '.join(db_context['available_sources'])}"
    if db_context.get("available_doc_types"):
        context_str += f"\nAvailable document types: {', '.join(db_context['available_doc_types'])}"
    if db_context.get("sample_documents"):
        context_str += f"\nSample documents (to understand content): {json.dumps(db_context['sample_documents'][:5], indent=2)}"

    user_prompt = f"""Analyze this search query from a user searching their enterprise knowledge base: "{query}"
{context_str}

Based on this query and the available data sources, determine:
1. What specific terms, entities, or concepts should be searched for in the database
2. Whether this is a conceptual query (needs semantic understanding) or factual query (needs exact keyword matching)
3. What search strategy will work best

Provide a JSON response with:
{{
  "intent": "informational|navigational|transactional",
  "query_type": "conceptual|factual|mixed",
  "entities": {{
    "people": ["name1", "name2"],
    "dates": ["date1"],
    "topics": ["topic1"],
    "keywords": ["keyword1", "search_term1"]
  }},
  "suggested_filters": {{
    "source": "optional source filter based on available sources",
    "doc_type": "optional document type based on available types",
    "time": "today|week|month|year|anytime"
  }},
  "search_strategy": {{
    "keyword_weight": 0.0-1.0,
    "semantic_weight": 0.0-1.0,
    "top_k": 10-50,
    "should_boost_semantic": true|false
  }},
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation of what to search for and why"
}}"""

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,  # Lower temperature for more consistent analysis
            response_format={"type": "json_object"}
        )
        
        result_text = response.choices[0].message.content
        result = json.loads(result_text)
        
        # Validate and normalize result
        normalized = {
            "intent": result.get("intent", "informational"),
            "query_type": result.get("query_type", "mixed"),
            "entities": result.get("entities", {}),
            "suggested_filters": result.get("suggested_filters", {}),
            "search_strategy": result.get("search_strategy", {
                "keyword_weight": 0.4,
                "semantic_weight": 0.6,
                "top_k": 20,
                "should_boost_semantic": False
            }),
            "confidence": result.get("confidence", 0.7),
            "reasoning": result.get("reasoning", "")
        }
        
        # Cache the result
        if use_cache:
            _query_cache[cache_key] = {
                "result": normalized,
                "cached_at": datetime.utcnow().isoformat()
            }
        
        return normalized
        
    except Exception as e:
        print(f"Error in LLM query understanding: {e}")
        # Fallback to rule-based
        from retrieval.query_understanding import analyze_query
        return analyze_query(query)


def clear_cache():
    """Clear the query understanding cache"""
    global _query_cache
    _query_cache = {}


def get_cached_queries() -> int:
    """Get number of cached queries"""
    return len(_query_cache)

