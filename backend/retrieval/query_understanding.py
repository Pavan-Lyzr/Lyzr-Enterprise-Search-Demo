"""
Query rewriting - extract search terms from user queries
Simple, effective query preprocessing for better keyword matching
"""
import re
from typing import List


def extract_search_terms(query: str) -> List[str]:
    """
    Extract search terms from a query by removing stop words.
    This is query rewriting - converting natural language to searchable keywords.
    
    Args:
        query: User's search query
        
    Returns:
        List of search terms for keyword matching
    """
    # Common stop words to remove
    stop_words = {
        'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
        'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
        'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
        'would', 'should', 'could', 'may', 'might', 'must', 'can', 'this',
        'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
        'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'her', 'its',
        'our', 'their', 'what', 'which', 'who', 'whom', 'whose', 'where',
        'when', 'why', 'how', 'all', 'each', 'every', 'both', 'few', 'more',
        'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
        'same', 'so', 'than', 'too', 'very', 'show', 'me', 'tell', 'about',
        'give', 'get', 'find', 'search', 'look', 'see'
    }
    
    # Clean and split query
    query_lower = query.lower().strip()
    
    # Remove common query patterns
    patterns_to_remove = [
        r'show\s+me\s+(all\s+)?about\s+',
        r'tell\s+me\s+(about|more\s+about)\s+',
        r'what\s+is\s+',
        r'what\s+are\s+',
        r'explain\s+',
        r'describe\s+',
        r'information\s+about\s+',
        r'details\s+about\s+',
        r'everything\s+about\s+',
        r'all\s+about\s+',
        r'search\s+for\s+',
        r'find\s+',
        r'look\s+for\s+',
    ]
    
    cleaned_query = query_lower
    for pattern in patterns_to_remove:
        cleaned_query = re.sub(pattern, '', cleaned_query, flags=re.IGNORECASE)
    
    # Split into words and filter
    words = re.findall(r'\b\w+\b', cleaned_query)
    
    # Remove stop words and very short words
    search_terms = [
        word for word in words 
        if word not in stop_words and len(word) > 2
    ]
    
    # If no terms extracted, use the original query (cleaned)
    if not search_terms:
        words = re.findall(r'\b\w+\b', query_lower)
        search_terms = [w for w in words if w not in stop_words and len(w) > 1]
    
    # If still empty, use the whole query
    if not search_terms:
        search_terms = [query_lower]
    
    # Remove duplicates while preserving order
    seen = set()
    unique_terms = []
    for term in search_terms:
        if term not in seen:
            seen.add(term)
            unique_terms.append(term)
    
    return unique_terms
