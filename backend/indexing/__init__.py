"""
Indexing module - document chunking, embedding, and indexing
"""
from indexing.chunking import chunk_text, create_chunk_metadata
from indexing.embeddings import EmbeddingService, get_embedding_service
from indexing.indexer import index_document, index_documents, reindex_document

__all__ = [
    "chunk_text",
    "create_chunk_metadata",
    "EmbeddingService",
    "get_embedding_service",
    "index_document",
    "index_documents",
    "reindex_document"
]

