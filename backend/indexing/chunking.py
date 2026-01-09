"""
Document chunking module - deterministic chunking with overlap
"""
from typing import List, Dict, Any
import re


# Default chunking parameters
DEFAULT_CHUNK_SIZE = 1000  # characters
DEFAULT_CHUNK_OVERLAP = 200  # characters
MIN_CHUNK_SIZE = 100  # Minimum chunk size to avoid tiny fragments


def chunk_text(
    text: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
    min_chunk_size: int = MIN_CHUNK_SIZE
) -> List[str]:
    """
    Split text into overlapping chunks deterministically.
    
    Strategy:
    1. Try to split on sentence boundaries first (periods, newlines)
    2. Fall back to word boundaries if needed
    3. Ensure overlap between chunks
    4. Skip chunks that are too small
    
    Args:
        text: Input text to chunk
        chunk_size: Target size for each chunk (in characters)
        chunk_overlap: Number of characters to overlap between chunks
        min_chunk_size: Minimum chunk size to keep
        
    Returns:
        List of text chunks
    """
    if not text or len(text.strip()) == 0:
        return []
    
    # Normalize whitespace but preserve structure
    text = re.sub(r'\s+', ' ', text.strip())
    
    if len(text) <= chunk_size:
        return [text]
    
    chunks = []
    start = 0
    
    while start < len(text):
        # Calculate end position
        end = start + chunk_size
        
        if end >= len(text):
            # Last chunk - take remaining text
            chunk = text[start:].strip()
            if len(chunk) >= min_chunk_size:
                chunks.append(chunk)
            break
        
        # Try to find a good break point (sentence boundary)
        # Look for sentence endings within the last 20% of the chunk
        search_start = max(start, end - chunk_size // 5)
        search_end = end
        
        # Look for sentence boundaries: . ! ? followed by space or newline
        sentence_pattern = r'[.!?]\s+'
        match = None
        
        # Search backwards from end for sentence boundary
        for i in range(search_end, search_start - 1, -1):
            if i < len(text) - 1:
                if re.match(sentence_pattern, text[i:i+2]):
                    match = i + 1
                    break
        
        if match:
            # Found sentence boundary
            chunk = text[start:match].strip()
            # Move start forward with overlap
            start = match - chunk_overlap
        else:
            # No sentence boundary found, try word boundary
            # Look for space within last 10% of chunk
            word_search_start = max(start, end - chunk_size // 10)
            space_pos = text.rfind(' ', word_search_start, end)
            
            if space_pos > start:
                chunk = text[start:space_pos].strip()
                start = space_pos - chunk_overlap + 1
            else:
                # No good break point, just cut at end
                chunk = text[start:end].strip()
                start = end - chunk_overlap
        
        # Only add chunk if it meets minimum size
        if len(chunk) >= min_chunk_size:
            chunks.append(chunk)
        
        # Safety check to prevent infinite loops
        if start <= chunks[-1].rfind(chunks[-1][:50]) if chunks else 0:
            # We're not making progress, force advance
            start = end - chunk_overlap
    
    return chunks


def create_chunk_metadata(
    chunk_text: str,
    chunk_index: int,
    total_chunks: int,
    document: Dict[str, Any],
    chunk_start_char: int = 0
) -> Dict[str, Any]:
    """
    Create metadata for a chunk.
    
    This metadata is stored with each chunk and includes:
    - Reference to parent document
    - Chunk position information
    - Source metadata (author, channel, etc.)
    - Timestamps
    
    Args:
        chunk_text: The chunk content
        chunk_index: Index of this chunk (0-based)
        total_chunks: Total number of chunks for this document
        document: The parent document dictionary
        chunk_start_char: Character position where chunk starts in original text
        
    Returns:
        Dictionary with chunk metadata
    """
    return {
        # Chunk identification
        "chunk_index": chunk_index,
        "total_chunks": total_chunks,
        "chunk_start_char": chunk_start_char,
        "chunk_length": len(chunk_text),
        
        # Parent document reference
        "document_id": str(document.get("_id", "")),
        "connector_id": document.get("connector_id", ""),
        "remote_id": document.get("remote_id", ""),
        "parent_id": document.get("parent_id", ""),
        # Relationship metadata for parent-child connections
        "thread_id": document.get("thread_id"),
        "conversation_id": document.get("conversation_id"),
        "hierarchy_level": document.get("hierarchy_level", 0),
        "is_thread_root": document.get("is_thread_root", False),
        "parent_document_id": None,  # Will be set if this is a reply/child
        
        # Source information
        "source": document.get("source", ""),
        "doc_type": document.get("doc_type", ""),
        "org_id": document.get("org_id", ""),
        
        # Document metadata
        "title": document.get("title", ""),
        "url": document.get("url", ""),
        "author_id": document.get("author_id", ""),
        "author_email": document.get("author_email"),
        "author_name": document.get("author_name", ""),
        
        # Timestamps
        "created_at": document.get("created_at"),
        "updated_at": document.get("updated_at"),
        "document_created_at": document.get("created_at"),
        "document_updated_at": document.get("updated_at"),
        
        # Permissions (inherit from document)
        "permissions": document.get("permissions", {"allow": [], "deny": []}),
        
        # Additional metadata from document
        "metadata": {
            **document.get("metadata", {}),
            "chunk_index": chunk_index,
            "total_chunks": total_chunks
        }
    }

