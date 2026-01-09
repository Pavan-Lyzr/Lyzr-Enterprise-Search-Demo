"""
Parent-child relationship queries for retrieving related documents
"""
from typing import List, Dict, Any, Optional
from utils.db import get_database
from bson import ObjectId


def get_thread_context(thread_id: str, source: str, limit: int = 50) -> List[Dict[str, Any]]:
    """
    Get all documents in a thread/conversation.
    
    Args:
        thread_id: Thread/conversation ID
        source: Source system (e.g., "slack")
        limit: Maximum number of documents to return
        
    Returns:
        List of document dictionaries sorted by creation time
    """
    db = get_database()
    collection = db["documents"]
    
    documents = list(collection.find({
        "thread_id": thread_id,
        "source": source,
        "is_deleted": False
    }).sort("created_at", 1).limit(limit))
    
    # Serialize documents
    for doc in documents:
        if "_id" in doc:
            doc["_id"] = str(doc["_id"])
        if "created_at" in doc and hasattr(doc["created_at"], "isoformat"):
            doc["created_at"] = doc["created_at"].isoformat()
        if "updated_at" in doc and hasattr(doc["updated_at"], "isoformat"):
            doc["updated_at"] = doc["updated_at"].isoformat()
    
    return documents


def get_channel_context(channel_id: str, source: str, limit: int = 50) -> List[Dict[str, Any]]:
    """
    Get recent documents in a channel/container.
    
    Args:
        channel_id: Channel/container ID (e.g., "slack:channel:C05BDEY79T4")
        source: Source system
        limit: Maximum number of documents to return
        
    Returns:
        List of document dictionaries sorted by creation time (newest first)
    """
    db = get_database()
    collection = db["documents"]
    
    documents = list(collection.find({
        "parent_id": channel_id,
        "source": source,
        "is_deleted": False
    }).sort("created_at", -1).limit(limit))
    
    # Serialize documents
    for doc in documents:
        if "_id" in doc:
            doc["_id"] = str(doc["_id"])
        if "created_at" in doc and hasattr(doc["created_at"], "isoformat"):
            doc["created_at"] = doc["created_at"].isoformat()
        if "updated_at" in doc and hasattr(doc["updated_at"], "isoformat"):
            doc["updated_at"] = doc["updated_at"].isoformat()
    
    return documents


def get_related_documents(document_id: str) -> Dict[str, Any]:
    """
    Get parent, siblings, and children of a document.
    
    Args:
        document_id: Document ID
        
    Returns:
        Dictionary with:
        - parent: Parent document (if exists)
        - siblings: List of sibling documents (same parent/thread)
        - children: List of child documents (replies)
    """
    db = get_database()
    collection = db["documents"]
    
    # Convert document_id to ObjectId if needed
    doc_id = document_id
    if isinstance(document_id, str):
        if ObjectId.is_valid(document_id):
            doc_id = ObjectId(document_id)
    
    # Get the document
    document = collection.find_one({"_id": doc_id})
    if not document:
        return {"parent": None, "siblings": [], "children": []}
    
    parent = None
    siblings = []
    children = []
    
    # Get parent document
    parent_id = document.get("parent_id")
    thread_id = document.get("thread_id")
    source = document.get("source")
    
    if thread_id and document.get("hierarchy_level", 0) > 0:
        # Find thread root as parent
        parent = collection.find_one({
            "thread_id": thread_id,
            "is_thread_root": True,
            "source": source
        })
    
    # Get siblings (same thread, different document)
    if thread_id:
        siblings = list(collection.find({
            "thread_id": thread_id,
            "source": source,
            "_id": {"$ne": doc_id},
            "is_deleted": False
        }).sort("created_at", 1).limit(20))
    
    # Get children (replies to this document)
    # This depends on source-specific logic
    if source == "slack":
        # For Slack, children are messages with same thread_id but higher hierarchy_level
        if thread_id:
            children = list(collection.find({
                "thread_id": thread_id,
                "source": source,
                "hierarchy_level": {"$gt": document.get("hierarchy_level", 0)},
                "is_deleted": False
            }).sort("created_at", 1).limit(20))
    
    # Serialize all documents
    def serialize_doc(doc):
        if doc and "_id" in doc:
            doc["_id"] = str(doc["_id"])
        if doc and "created_at" in doc and hasattr(doc["created_at"], "isoformat"):
            doc["created_at"] = doc["created_at"].isoformat()
        if doc and "updated_at" in doc and hasattr(doc["updated_at"], "isoformat"):
            doc["updated_at"] = doc["updated_at"].isoformat()
        return doc
    
    return {
        "parent": serialize_doc(parent),
        "siblings": [serialize_doc(s) for s in siblings],
        "children": [serialize_doc(c) for c in children]
    }

