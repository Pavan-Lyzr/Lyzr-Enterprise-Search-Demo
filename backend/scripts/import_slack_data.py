"""
Import Slack data from JSON file, refactor to schema, and index
"""
import json
import sys
from datetime import datetime
from typing import List, Dict, Any
from bson import ObjectId
from pymongo import UpdateOne
from dotenv import load_dotenv

load_dotenv()

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from utils.db import get_database
from indexing.indexer import index_document

# Fields to remove (will be set during indexing)
FIELDS_TO_REMOVE = [
    "embedding_model",
    "embedding_updated_at",
    "_id",  # MongoDB will generate this
    "deleted_at",  # Not in schema
]

# Fields that need datetime conversion
DATE_FIELDS = ["created_at", "updated_at", "indexed_at"]


def parse_date(date_value: Any) -> datetime:
    """Parse date from various formats"""
    if isinstance(date_value, datetime):
        return date_value
    if isinstance(date_value, dict):
        # Handle MongoDB date format: {"$date": "2023-06-08T08:55:57.185Z"}
        if "$date" in date_value:
            date_str = date_value["$date"]
            # Parse ISO format
            if date_str.endswith("Z"):
                date_str = date_str[:-1] + "+00:00"
            return datetime.fromisoformat(date_str)
    if isinstance(date_value, str):
        # Try parsing ISO format string
        if date_value.endswith("Z"):
            date_value = date_value[:-1] + "+00:00"
        return datetime.fromisoformat(date_value)
    raise ValueError(f"Cannot parse date: {date_value}")


def refactor_document(doc: Dict[str, Any]) -> Dict[str, Any]:
    """
    Refactor document to match current schema:
    - Remove embedding_model and embedding_updated_at (set during indexing)
    - Remove _id (MongoDB will generate)
    - Remove deleted_at (not in schema)
    - Convert date strings to datetime objects
    - Set is_fetched=True and is_indexed=False
    """
    # Create a copy
    refactored = doc.copy()
    
    # Remove fields not in schema
    for field in FIELDS_TO_REMOVE:
        refactored.pop(field, None)
    
    # Convert date fields
    for field in DATE_FIELDS:
        if field in refactored and refactored[field]:
            try:
                refactored[field] = parse_date(refactored[field])
            except Exception as e:
                print(f"Warning: Could not parse {field}: {e}")
                # Set to current time as fallback
                refactored[field] = datetime.utcnow()
    
    # Set indexed_at if not present
    if "indexed_at" not in refactored or not refactored["indexed_at"]:
        refactored["indexed_at"] = datetime.utcnow()
    
    # Set is_fetched and is_indexed flags
    refactored["is_fetched"] = True
    refactored["is_indexed"] = False
    
    # Extract relationship metadata for Slack
    if refactored.get("source") == "slack":
        metadata = refactored.get("metadata", {})
        
        # Extract thread information
        thread_ts = metadata.get("thread_ts")
        channel_id = metadata.get("channel_id")
        
        # Set thread_id (use thread_ts if in thread, otherwise use remote_id for root)
        if thread_ts:
            refactored["thread_id"] = thread_ts
            refactored["is_thread_root"] = False
            refactored["hierarchy_level"] = 1  # Reply to thread
        else:
            # Root message - thread_id is same as remote_id
            refactored["thread_id"] = refactored.get("remote_id")
            refactored["is_thread_root"] = True
            refactored["hierarchy_level"] = 0
        
        # Set parent_id (channel for Slack)
        if channel_id:
            refactored["parent_id"] = f"slack:channel:{channel_id}"
        
        # reply_count will be calculated later during indexing
        refactored["reply_count"] = 0
    
    # Ensure permissions structure
    if "permissions" not in refactored:
        refactored["permissions"] = {
            "allow": [f"org:{refactored.get('org_id', '')}"],
            "deny": []
        }
    elif not isinstance(refactored["permissions"], dict):
        refactored["permissions"] = {
            "allow": [f"org:{refactored.get('org_id', '')}"],
            "deny": []
        }
    
    # Ensure metadata is a dict
    if "metadata" not in refactored:
        refactored["metadata"] = {}
    elif not isinstance(refactored["metadata"], dict):
        refactored["metadata"] = {}
    
    return refactored


def import_documents(json_file: str, batch_size: int = 1000) -> Dict[str, Any]:
    """
    Import documents from JSON file into MongoDB
    
    Args:
        json_file: Path to JSON file
        batch_size: Number of documents to insert per batch
        
    Returns:
        Statistics about the import
    """
    print(f"Loading documents from {json_file}...")
    with open(json_file, 'r', encoding='utf-8') as f:
        documents = json.load(f)
    
    print(f"Found {len(documents)} documents")
    
    db = get_database()
    collection = db.documents
    
    # Refactor documents
    print("Refactoring documents to match schema...")
    refactored_docs = []
    skipped = 0
    
    for i, doc in enumerate(documents):
        try:
            # Skip deleted documents
            if doc.get("is_deleted", False):
                skipped += 1
                continue
            
            refactored = refactor_document(doc)
            refactored_docs.append(refactored)
            
            if (i + 1) % 1000 == 0:
                print(f"  Processed {i + 1}/{len(documents)} documents...")
        except Exception as e:
            print(f"Error refactoring document {i}: {e}")
            skipped += 1
            continue
    
    print(f"Refactored {len(refactored_docs)} documents (skipped {skipped} deleted)")
    
    # Insert documents in batches
    print("Inserting documents into MongoDB...")
    inserted_count = 0
    updated_count = 0
    error_count = 0
    
    for i in range(0, len(refactored_docs), batch_size):
        batch = refactored_docs[i:i + batch_size]
        
        # Use upsert based on remote_id + org_id + source to avoid duplicates
        operations = []
        for doc in batch:
            query = {
                "remote_id": doc["remote_id"],
                "org_id": doc["org_id"],
                "source": doc["source"]
            }
            operation = UpdateOne(
                query,
                {"$set": doc},
                upsert=True
            )
            operations.append(operation)
        
        try:
            result = collection.bulk_write(operations, ordered=False)
            inserted_count += result.upserted_count
            updated_count += result.modified_count
            
            if (i + batch_size) % 5000 == 0 or i + batch_size >= len(refactored_docs):
                print(f"  Inserted/Updated {i + batch_size}/{len(refactored_docs)} documents...")
        except Exception as e:
            print(f"Error inserting batch {i}-{i+batch_size}: {e}")
            error_count += len(batch)
    
    print(f"\nImport complete!")
    print(f"  Inserted: {inserted_count}")
    print(f"  Updated: {updated_count}")
    print(f"  Errors: {error_count}")
    
    return {
        "total": len(documents),
        "refactored": len(refactored_docs),
        "skipped": skipped,
        "inserted": inserted_count,
        "updated": updated_count,
        "errors": error_count
    }


def index_all_documents(org_id: str = None, source: str = "slack", batch_size: int = 100) -> Dict[str, Any]:
    """
    Index all unindexed documents (create chunks and embeddings)
    
    Args:
        org_id: Filter by org_id (optional)
        source: Filter by source (default: slack)
        batch_size: Number of documents to index per batch
        
    Returns:
        Statistics about indexing
    """
    print(f"\nStarting indexing process...")
    db = get_database()
    collection = db.documents
    
    # Find unindexed documents
    query = {
        "is_indexed": False,
        "is_fetched": True,
        "is_deleted": False
    }
    if org_id:
        query["org_id"] = org_id
    if source:
        query["source"] = source
    
    unindexed = list(collection.find(query))
    print(f"Found {len(unindexed)} unindexed documents")
    
    if len(unindexed) == 0:
        return {"indexed": 0, "errors": 0}
    
    indexed_count = 0
    error_count = 0
    
    for i, doc in enumerate(unindexed):
        try:
            doc_id = str(doc["_id"])
            result = index_document(doc_id)
            
            if result["status"] == "success":
                indexed_count += 1
            else:
                error_count += 1
                print(f"Error indexing {doc_id}: {result.get('error', 'Unknown error')}")
            
            if (i + 1) % 10 == 0:
                print(f"  Indexed {i + 1}/{len(unindexed)} documents...")
        except Exception as e:
            error_count += 1
            print(f"Error indexing document {i}: {e}")
    
    print(f"\nIndexing complete!")
    print(f"  Indexed: {indexed_count}")
    print(f"  Errors: {error_count}")
    
    return {
        "indexed": indexed_count,
        "errors": error_count
    }


def main():
    """Main function"""
    json_file = "/Users/teja/Downloads/lyzr_search.documents.json"
    
    if len(sys.argv) > 1:
        json_file = sys.argv[1]
    
    print("=" * 60)
    print("Slack Data Import and Indexing")
    print("=" * 60)
    
    # Step 1: Import documents
    import_stats = import_documents(json_file)
    
    # Step 2: Index documents
    index_stats = index_all_documents(
        org_id="69559ecc727bfa2037c1d9ec",
        source="slack"
    )
    
    print("\n" + "=" * 60)
    print("Summary")
    print("=" * 60)
    print(f"Import: {import_stats['inserted']} inserted, {import_stats['updated']} updated")
    print(f"Indexing: {index_stats['indexed']} indexed, {index_stats['errors']} errors")
    print("=" * 60)


if __name__ == "__main__":
    main()

