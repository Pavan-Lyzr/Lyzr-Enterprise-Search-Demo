"""
Document indexing module - chunks documents and stores with embeddings
"""
from typing import List, Dict, Any, Optional
from datetime import datetime
from utils.db import get_database
from indexing.chunking import chunk_text, create_chunk_metadata
from indexing.embeddings import get_embedding_service
from bson import ObjectId
import uuid


# Collection names
CHUNKS_COLLECTION = "chunks"
DOCUMENTS_COLLECTION = "documents"


def index_document(
    document_id: str,
    chunk_size: int = 1000,
    chunk_overlap: int = 200,
    force_reindex: bool = False
) -> Dict[str, Any]:
    """
    Index a single document by chunking and generating embeddings.
    
    Process:
    1. Fetch document from database
    2. Chunk the content_blob
    3. Generate embeddings for each chunk
    4. Store chunks with metadata
    5. Update document.is_indexed flag
    
    Args:
        document_id: MongoDB _id of the document to index
        chunk_size: Size of chunks in characters
        chunk_overlap: Overlap between chunks in characters
        force_reindex: If True, delete existing chunks and re-index
        
    Returns:
        Dictionary with indexing results:
        {
            "document_id": str,
            "chunks_created": int,
            "chunks_deleted": int,
            "status": "success" | "error",
            "error": str (if status is error)
        }
    """
    try:
        db = get_database()
        documents_collection = db[DOCUMENTS_COLLECTION]
        chunks_collection = db[CHUNKS_COLLECTION]
        
        # Convert document_id to ObjectId if it's a string
        doc_id = document_id
        if isinstance(document_id, str):
            if ObjectId.is_valid(document_id):
                doc_id = ObjectId(document_id)
        
        # Fetch document
        document = documents_collection.find_one({"_id": doc_id})
        if not document:
            return {
                "status": "error",
                "error": f"Document {document_id} not found",
                "document_id": str(document_id),
                "chunks_created": 0,
                "chunks_deleted": 0
            }
        
        # Check if already indexed
        if document.get("is_indexed") and not force_reindex:
            # Count existing chunks
            existing_chunks = chunks_collection.count_documents({
                "document_id": str(doc_id)
            })
            return {
                "status": "success",
                "document_id": str(doc_id),
                "chunks_created": 0,
                "chunks_deleted": 0,
                "message": f"Document already indexed with {existing_chunks} chunks"
            }
        
        # Get document content
        content = document.get("content_blob", "")
        if not content or len(content.strip()) == 0:
            return {
                "status": "error",
                "error": "Document has no content to index",
                "document_id": str(document_id),
                "chunks_created": 0,
                "chunks_deleted": 0
            }
        
        # Delete existing chunks if re-indexing
        chunks_deleted = 0
        if force_reindex or document.get("is_indexed"):
            result = chunks_collection.delete_many({"document_id": str(doc_id)})
            chunks_deleted = result.deleted_count
            print(f"Deleted {chunks_deleted} existing chunks for document {doc_id}")
        
        # Get parent/thread context for contextual chunking
        parent_doc = None
        thread_docs = []
        thread_id = document.get("thread_id")
        parent_id = document.get("parent_id")
        
        # Fetch parent document if this is a reply
        if parent_id and document.get("hierarchy_level", 0) > 0:
            # Try to find parent document by remote_id or parent_id
            # This is source-specific logic
            if document.get("source") == "slack":
                # For Slack, parent_id is channel, thread_id is thread
                # We want to get the thread root message
                if thread_id:
                    parent_doc = documents_collection.find_one({
                        "thread_id": thread_id,
                        "is_thread_root": True,
                        "source": "slack"
                    })
        
        # Fetch sibling documents in same thread for context
        if thread_id:
            thread_docs = list(documents_collection.find({
                "thread_id": thread_id,
                "source": document.get("source"),
                "_id": {"$ne": doc_id}  # Exclude current document
            }).limit(10).sort("created_at", 1))  # Sort by creation time
        
        # Chunk the document with context
        chunks = chunk_text(content, chunk_size=chunk_size, chunk_overlap=chunk_overlap)
        
        if not chunks:
            return {
                "status": "error",
                "error": "No chunks created from document content",
                "document_id": str(doc_id),
                "chunks_created": 0,
                "chunks_deleted": chunks_deleted
            }
        
        print(f"Created {len(chunks)} chunks for document {doc_id}")
        
        # Prepare chunks for storage
        chunks_to_insert = []
        current_pos = 0
        
        # Build conversation context from parent and thread
        conversation_context = ""
        if parent_doc:
            parent_content = parent_doc.get("content_blob", "")[:500]  # Limit context length
            conversation_context += f"Parent: {parent_content}\n\n"
        
        if thread_docs:
            thread_content = "\n".join([
                f"{doc.get('author_name', 'Unknown')}: {doc.get('content_blob', '')[:200]}"
                for doc in thread_docs[:5]  # Limit to 5 sibling messages
            ])
            conversation_context += f"Thread context:\n{thread_content}\n\n"
        
        # Generate embeddings with context for first chunk
        # For other chunks, use regular content
        embedding_service = get_embedding_service()
        chunks_for_embedding = []
        for idx, chunk_content in enumerate(chunks):
            if idx == 0 and conversation_context:
                # Add context to first chunk for better semantic understanding
                contextual_content = f"{conversation_context}{chunk_content}"
                chunks_for_embedding.append(contextual_content)
            else:
                chunks_for_embedding.append(chunk_content)
        
        # Generate embeddings (with context for first chunk)
        print(f"Generating embeddings for {len(chunks)} chunks...")
        embeddings = embedding_service.embed_batch(chunks_for_embedding)
        
        for idx, (chunk_content, embedding) in enumerate(zip(chunks, embeddings)):
            # Create contextual chunk with parent/thread context
            contextual_content = chunk_content
            if conversation_context and idx == 0:  # Add context to first chunk
                contextual_content = f"{conversation_context}{chunk_content}"
            
            chunk_metadata = create_chunk_metadata(
                chunk_text=contextual_content,
                chunk_index=idx,
                total_chunks=len(chunks),
                document=document,
                chunk_start_char=current_pos
            )
            
            # Update metadata with conversation context and sibling count
            chunk_metadata["conversation_context"] = conversation_context if idx == 0 else None
            chunk_metadata["sibling_count"] = len(thread_docs)
            
            # Set parent_document_id if this is a reply
            if parent_doc:
                chunk_metadata["parent_document_id"] = str(parent_doc.get("_id", ""))
            
            # Create chunk document
            # Use contextual content for embedding, but store original in content
            chunk_doc = {
                "_id": str(uuid.uuid4()),
                "chunk_id": f"{str(doc_id)}_chunk_{idx}",
                "content": chunk_content,  # Store original content
                "embedding": embedding,  # Embedding is based on contextual_content
                "embedding_model": embedding_service.model,
                "indexed_at": datetime.utcnow(),
                **chunk_metadata
            }
            
            chunks_to_insert.append(chunk_doc)
            current_pos += len(chunk_content) - chunk_overlap  # Approximate position
        
        # Insert chunks in batch
        if chunks_to_insert:
            chunks_collection.insert_many(chunks_to_insert)
            print(f"Inserted {len(chunks_to_insert)} chunks into database")
        
        # Update document to mark as indexed
        documents_collection.update_one(
            {"_id": doc_id},
            {
                "$set": {
                    "is_indexed": True,
                    "indexed_at": datetime.utcnow(),
                    "embedding_model": embedding_service.model,
                    "embedding_updated_at": datetime.utcnow()
                }
            }
        )
        
        return {
            "status": "success",
            "document_id": str(doc_id),
            "chunks_created": len(chunks_to_insert),
            "chunks_deleted": chunks_deleted,
            "total_chunks": len(chunks_to_insert)
        }
        
    except Exception as e:
        print(f"Error indexing document {document_id}: {e}")
        import traceback
        traceback.print_exc()
        return {
            "status": "error",
            "error": str(e),
            "document_id": str(document_id),
            "chunks_created": 0,
            "chunks_deleted": chunks_deleted if 'chunks_deleted' in locals() else 0
        }


def index_documents(
    org_id: Optional[str] = None,
    connector_id: Optional[str] = None,
    source: Optional[str] = None,
    limit: Optional[int] = None,
    chunk_size: int = 1000,
    chunk_overlap: int = 200,
    force_reindex: bool = False
) -> Dict[str, Any]:
    """
    Index multiple documents.
    
    Finds documents that need indexing (is_fetched=True, is_indexed=False)
    and indexes them in batches.
    
    Args:
        org_id: Filter by organization ID
        connector_id: Filter by connector ID
        source: Filter by source (e.g., "gmail", "google-drive")
        limit: Maximum number of documents to index (None = all)
        chunk_size: Size of chunks in characters
        chunk_overlap: Overlap between chunks in characters
        force_reindex: If True, re-index even already-indexed documents
        
    Returns:
        Dictionary with indexing results:
        {
            "documents_processed": int,
            "documents_indexed": int,
            "total_chunks_created": int,
            "errors": List[str]
        }
    """
    try:
        db = get_database()
        documents_collection = db[DOCUMENTS_COLLECTION]
        
        # Build query for documents to index
        query = {
            "is_fetched": True,
            "is_deleted": False
        }
        
        if not force_reindex:
            query["is_indexed"] = False
        
        if org_id:
            query["org_id"] = org_id
        if connector_id:
            query["connector_id"] = connector_id
        if source:
            query["source"] = source
        
        # Find documents to index
        documents = list(documents_collection.find(query).limit(limit) if limit else documents_collection.find(query))
        
        if not documents:
            return {
                "documents_processed": 0,
                "documents_indexed": 0,
                "total_chunks_created": 0,
                "errors": []
            }
        
        print(f"Found {len(documents)} documents to index")
        
        # Index each document
        documents_indexed = 0
        total_chunks_created = 0
        errors = []
        
        # Progress logging
        log_interval = max(1, len(documents) // 100)  # Log every 1% or every document if < 100
        if log_interval > 100:
            log_interval = 100  # Log at most every 100 documents
        
        for idx, doc in enumerate(documents, 1):
            doc_id = doc["_id"]
            result = index_document(
                document_id=doc_id,
                chunk_size=chunk_size,
                chunk_overlap=chunk_overlap,
                force_reindex=force_reindex
            )
            
            if result["status"] == "success":
                documents_indexed += 1
                total_chunks_created += result["chunks_created"]
            else:
                errors.append(f"Document {doc_id}: {result.get('error', 'Unknown error')}")
            
            # Log progress periodically
            if idx % log_interval == 0 or idx == len(documents):
                progress_pct = (idx / len(documents)) * 100
                print(f"📊 Progress: {idx}/{len(documents)} ({progress_pct:.1f}%) - "
                      f"Indexed: {documents_indexed}, Chunks: {total_chunks_created}, Errors: {len(errors)}")
        
        return {
            "documents_processed": len(documents),
            "documents_indexed": documents_indexed,
            "total_chunks_created": total_chunks_created,
            "errors": errors
        }
        
    except Exception as e:
        print(f"Error in index_documents: {e}")
        import traceback
        traceback.print_exc()
        return {
            "documents_processed": 0,
            "documents_indexed": 0,
            "total_chunks_created": 0,
            "errors": [str(e)]
        }


def reindex_document(document_id: str) -> Dict[str, Any]:
    """
    Re-index a document (delete old chunks and create new ones).
    
    Args:
        document_id: MongoDB _id of the document to re-index
        
    Returns:
        Result dictionary from index_document()
    """
    return index_document(document_id, force_reindex=True)

