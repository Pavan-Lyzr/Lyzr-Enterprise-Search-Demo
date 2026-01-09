"""
MongoDB index creation for optimal query performance
"""
from .db import get_database
from pymongo import ASCENDING, DESCENDING, TEXT


def create_indexes():
    """
    Create all necessary indexes for optimal query performance.
    
    This should be run once during setup or migration.
    """
    db = get_database()
    
    # Documents collection indexes
    documents_collection = db["documents"]
    
    # Index 1: org_id + source + is_indexed (for finding unindexed documents)
    documents_collection.create_index(
        [("org_id", ASCENDING), ("source", ASCENDING), ("is_indexed", ASCENDING)],
        name="idx_org_source_indexed"
    )
    
    # Index 2: org_id + source + doc_type + created_at (for filtered searches)
    documents_collection.create_index(
        [("org_id", ASCENDING), ("source", ASCENDING), ("doc_type", ASCENDING), ("created_at", DESCENDING)],
        name="idx_org_source_type_date"
    )
    
    # Index 3: parent_id + source (for parent-child queries)
    documents_collection.create_index(
        [("parent_id", ASCENDING), ("source", ASCENDING)],
        name="idx_parent_source"
    )
    
    # Index 4: thread_id + source (for thread-based queries)
    documents_collection.create_index(
        [("thread_id", ASCENDING), ("source", ASCENDING)],
        name="idx_thread_source",
        sparse=True  # Sparse index since not all documents have thread_id
    )
    
    # Index 5: org_id + created_at (for date range queries)
    documents_collection.create_index(
        [("org_id", ASCENDING), ("created_at", ASCENDING)],
        name="idx_org_created"
    )
    
    # Index 6: connector_id (for connector-specific queries)
    documents_collection.create_index(
        [("connector_id", ASCENDING)],
        name="idx_connector"
    )
    
    # Chunks collection indexes
    chunks_collection = db["chunks"]
    
    # Index 1: org_id + source + doc_type (for filtered chunk queries)
    chunks_collection.create_index(
        [("org_id", ASCENDING), ("source", ASCENDING), ("doc_type", ASCENDING)],
        name="idx_chunk_org_source_type"
    )
    
    # Index 2: document_id (for finding all chunks of a document)
    chunks_collection.create_index(
        [("document_id", ASCENDING)],
        name="idx_chunk_document"
    )
    
    # Index 3: parent_id + source (for parent-child chunk queries)
    chunks_collection.create_index(
        [("parent_id", ASCENDING), ("source", ASCENDING)],
        name="idx_chunk_parent_source"
    )
    
    # Index 4: thread_id + source (for thread-based chunk queries)
    chunks_collection.create_index(
        [("thread_id", ASCENDING), ("source", ASCENDING)],
        name="idx_chunk_thread_source",
        sparse=True
    )
    
    # Index 5: org_id + created_at (for date range queries on chunks)
    chunks_collection.create_index(
        [("org_id", ASCENDING), ("created_at", ASCENDING)],
        name="idx_chunk_org_created"
    )
    
    # Index 6: document_id + chunk_index (for ordered chunk retrieval)
    chunks_collection.create_index(
        [("document_id", ASCENDING), ("chunk_index", ASCENDING)],
        name="idx_chunk_doc_index"
    )
    
    print("✓ Created all MongoDB indexes")


def ensure_indexes():
    """
    Ensure all indexes exist (idempotent).
    Calls create_indexes which will skip if indexes already exist.
    """
    try:
        create_indexes()
    except Exception as e:
        # Indexes might already exist, which is fine
        if "already exists" in str(e).lower() or "duplicate" in str(e).lower():
            print("✓ Indexes already exist")
        else:
            raise


if __name__ == "__main__":
    ensure_indexes()

