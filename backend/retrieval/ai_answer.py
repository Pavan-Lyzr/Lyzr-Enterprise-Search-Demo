"""
AI Answer Generation - Simple RAG answer synthesis from search results
Uses OpenAI to generate concise answers from retrieved chunks
"""
import os
from typing import List, Dict, Any
from dotenv import load_dotenv

load_dotenv()


def generate_ai_answer(
    query: str,
    search_results: List[Dict[str, Any]],
    max_tokens: int = 500
) -> Dict[str, Any]:
    """
    Generate a concise AI answer from search results using OpenAI.
    Pure RAG - only uses information from provided search results.
    
    Args:
        query: The user's search query
        search_results: List of search result dictionaries from retrieval
        max_tokens: Maximum tokens for the answer (default 500 for concise)
        
    Returns:
        Dictionary with:
        - answer: str - Generated answer text (ONLY from provided results)
        - citations: List[Dict] - Citations from sources used
        - confidence: float - Confidence score (0-1)
    """
    # If no results, return early
    if not search_results or len(search_results) == 0:
        return {
            "answer": f"I couldn't find any information about '{query}' in your knowledge base.",
            "citations": [],
            "confidence": 0.0,
            "model": "fallback",
            "sources_used": 0
        }
    
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise ValueError("OPENAI_API_KEY environment variable must be set")
    
    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)
    except ImportError:
        raise ImportError(
            "openai package is required. Install with: pip install openai"
        )
    
    # Results are already sorted by relevance from retrieval
    sorted_results = sorted(
        search_results,
        key=lambda x: x.get("score", 0),
        reverse=True
    )
    
    # Prepare context from top results (use top 5-7 for quality)
    context_parts = []
    citations = []
    top_n = min(7, len(sorted_results))
    
    for i, result in enumerate(sorted_results[:top_n]):
        document = result.get("document", {})
        if not document:
            continue
        
        # Extract content
        content = result.get("content", "")
        if not content:
            continue
        
        # Use more context per result (600-700 chars)
        content = content[:650]
        
        # Extract metadata
        title = document.get("title", "Untitled")
        source = document.get("source", "Unknown")
        url = document.get("url", "")
        author = document.get("author_name", "")
        
        context_parts.append(
            f"[Source {i+1}: {title} ({source})]\n{content}\n"
        )
        
        citations.append({
            "id": str(i + 1),
            "title": title,
            "source": source,
            "url": url,
            "author": author,
            "snippet": content[:200] + "..." if len(content) > 200 else content
        })
    
    context = "\n".join(context_parts)
    
    # If no valid context, return early
    if not context or not context.strip():
        return {
            "answer": f"I couldn't find any information about '{query}' in your knowledge base.",
            "citations": [],
            "confidence": 0.0,
            "model": "fallback",
            "sources_used": 0
        }
    
    # Simple, focused prompt
    system_prompt = """You are an assistant helping users find information from their knowledge base.

CRITICAL RULES:
- ONLY use information from the provided search results
- DO NOT use general knowledge or information outside the results
- Keep answers SHORT and FOCUSED (2-4 sentences)
- If information isn't in the results, say so clearly
- Only synthesize what is actually in the provided results"""

    user_prompt = f"""Based ONLY on the search results below, provide a SHORT answer to this query.

Query: "{query}"

Search Results:
{context}

Answer (SHORT, 2-4 sentences, based ONLY on the results above):"""
    
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            max_tokens=max_tokens,
            temperature=0.7,
        )
        
        answer_text = response.choices[0].message.content.strip()
        
        # Calculate confidence based on result scores
        avg_score = sum(r.get("score", 0) for r in search_results[:5]) / min(5, len(search_results)) if search_results else 0
        confidence = min(1.0, avg_score * 1.2)
        
        return {
            "answer": answer_text,
            "citations": citations,
            "confidence": confidence,
            "model": "gpt-4o-mini",
            "sources_used": len(citations)
        }
        
    except Exception as e:
        print(f"Error generating AI answer: {e}")
        # Fallback: simple answer from top results
        return {
            "answer": _generate_fallback_answer(query, search_results),
            "citations": citations,
            "confidence": 0.5,
            "model": "fallback",
            "sources_used": len(citations),
            "error": str(e)
        }


def _generate_fallback_answer(query: str, search_results: List[Dict[str, Any]]) -> str:
    """Generate a simple fallback answer if OpenAI fails"""
    if not search_results:
        return f"I couldn't find any relevant information about '{query}' in your knowledge base."
    
    answer_parts = [f"I found {len(search_results)} result(s) for '{query}'. Here are the most relevant:\n\n"]
    
    for i, result in enumerate(search_results[:3], 1):
        document = result.get("document", {})
        content = result.get("content", "")
        title = document.get("title", "Untitled")
        content = content[:300] if content else ""
        source = document.get("source", "Unknown")
        
        answer_parts.append(f"**{i}. {title}** ({source})\n{content}...\n\n")
    
    return "".join(answer_parts)
