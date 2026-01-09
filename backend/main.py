from fastapi import FastAPI, HTTPException, Query, Request, BackgroundTasks
from fastapi import Request as FastAPIRequest
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from typing import Optional
from utils.db import get_database
from models import Document, DocumentCreate, DocumentQuery
from connectors.models import Connector, ConnectorCreate, ConnectorStatus
from connectors.factory import create_connector, get_available_connectors
from connectors.storage import (
    create_connector as create_connector_storage,
    get_connector,
    get_connectors_by_org,
    update_connector_tokens,
    update_connector_status,
    delete_connector
)
from connectors.models import ConnectorStatus
from connectors.sync import sync_connector
from bson import ObjectId
from datetime import datetime
import json
import uuid
import os
from utils.db_indexes import ensure_indexes
# BackgroundTasks is used for concurrent syncs

app = FastAPI(title="Lyzr Enterprise Search API", version="1.0.0")

# Ensure indexes are created on startup
@app.on_event("startup")
async def startup_event():
    """Create MongoDB indexes on application startup"""
    try:
        ensure_indexes()
    except Exception as e:
        print(f"Warning: Could not create indexes: {e}")

# FastAPI BackgroundTasks handles concurrent syncs automatically

# Enable CORS for Next.js frontend
# Allow all origins in production (you can restrict this to your Render frontend URL)
cors_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5000",
    "http://127.0.0.1:5000",
]
# Add Render frontend URL if provided via environment variable
if frontend_url := os.getenv("FRONTEND_URL"):
    cors_origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def serialize_document(doc: dict) -> dict:
    """Convert MongoDB document to JSON-serializable format"""
    if "_id" in doc:
        doc["_id"] = str(doc["_id"])
    # Convert ObjectId and datetime objects
    for key, value in doc.items():
        if isinstance(value, ObjectId):
            doc[key] = str(value)
        elif isinstance(value, datetime):
            doc[key] = value.isoformat()
    return doc


@app.get("/")
async def root():
    return {"message": "Lyzr Enterprise Search API", "status": "running"}


@app.post("/api/clear-db")
async def clear_database():
    """Clear all documents and connectors from the database (use with caution!)"""
    try:
        db = get_database()
        
        # Clear documents collection
        documents_collection = db.documents
        doc_count = documents_collection.count_documents({})
        documents_collection.delete_many({})
        
        # Clear connectors collection
        connectors_collection = db.connectors
        conn_count = connectors_collection.count_documents({})
        connectors_collection.delete_many({})
        
        return {
            "success": True,
            "message": "Database cleared successfully",
            "documents_deleted": doc_count,
            "connectors_deleted": conn_count
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


@app.get("/api/test-db")
async def test_db():
    """Test MongoDB connection"""
    try:
        db = get_database()
        
        # Test connection
        db.client.admin.command('ping')
        
        # Get database name
        db_name = db.name
        
        # List collections
        collections = db.list_collection_names()
        
        # Count documents
        documents_collection = db.documents
        total_docs = documents_collection.count_documents({})
        
        # Get sample documents
        sample_docs = list(
            documents_collection.find({"is_deleted": False})
            .limit(3)
            .sort("indexed_at", -1)
        )
        
        # Serialize sample docs
        for doc in sample_docs:
            serialize_document(doc)
        
        return {
            "success": True,
            "message": "Database connection test successful",
            "results": {
                "connected": True,
                "database": db_name,
                "collections": collections,
                "totalDocuments": total_docs,
                "sampleDocuments": sample_docs,
                "timestamp": datetime.utcnow().isoformat(),
            },
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={
                "success": False,
                "error": str(e),
                "message": "Database connection test failed",
            }
        )


@app.get("/api/documents")
async def get_documents(
    org_id: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    doc_type: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=1000),
    skip: int = Query(0, ge=0),
):
    """Get documents with optional filters"""
    try:
        db = get_database()
        collection = db.documents
        
        # Build query
        query = {"is_deleted": False}
        if org_id:
            query["org_id"] = org_id
        if source:
            query["source"] = source
        if doc_type:
            query["doc_type"] = doc_type
        
        # Get documents
        documents = list(
            collection.find(query)
            .limit(limit)
            .skip(skip)
            .sort("indexed_at", -1)
        )
        
        # Serialize documents
        for doc in documents:
            serialize_document(doc)
        
        # Get total count
        total = collection.count_documents(query)
        
        return {
            "success": True,
            "data": documents,
            "total": total,
            "limit": limit,
            "skip": skip,
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={
                "success": False,
                "error": str(e),
            }
        )


@app.get("/api/documents/search")
async def search_documents(
    q: str = Query(..., description="Search query"),
    org_id: Optional[str] = Query(None),
    source: Optional[str] = Query(None, description="Single source filter"),
    sources: Optional[str] = Query(None, description="Comma-separated list of sources"),
    doc_type: Optional[str] = Query(None),
    author_id: Optional[str] = Query(None),
    connector_id: Optional[str] = Query(None),
    limit: int = Query(10, ge=1, le=100),
    search_type: str = Query("hybrid", description="Search type: keyword, semantic, or hybrid"),
    keyword_weight: float = Query(0.4, ge=0.0, le=1.0),
    semantic_weight: float = Query(0.6, ge=0.0, le=1.0),
    min_score: float = Query(0.0, ge=0.0, le=1.0),
    time: Optional[str] = Query(None, description="Time filter: today, week, month, year"),
    no_cache: bool = Query(False, description="Bypass cache for fresh results"),
):
    """
    Advanced search with keyword, semantic, or hybrid retrieval.
    
    Uses the indexing system to search across chunked documents with:
    - BM25 keyword search
    - Vector similarity search
    - Hybrid combination of both
    """
    try:
        from retrieval.retriever import SearchFilters, search, keyword_search, semantic_search, hybrid_search
        from datetime import datetime
        
        # Handle multiple sources - if sources param provided, parse and map them
        source_list = None
        final_source = source
        if sources:
            # Parse comma-separated sources
            parsed_sources = [s.strip() for s in sources.split(',') if s.strip()]
            if parsed_sources:
                # Map frontend source IDs to database source names
                source_mapping = {
                    'slack': 'slack',
                    'gmail': 'gmail',
                    'github': 'github',
                    'calendar': 'google-calendar',
                    'gcal': 'google-calendar',
                    'google-calendar': 'google-calendar',
                    'linear': 'linear',
                    'notion': 'notion',
                    'drive': 'google-drive',
                    'google-drive': 'google-drive',
                }
                # Map all sources to their database names
                source_list = [source_mapping.get(s, s) for s in parsed_sources]
                # For backward compatibility, also set final_source to first one
                final_source = source_list[0] if source_list else None
        
        # Log the search request to track new queries
        print(f"\n=== NEW SEARCH REQUEST ===")
        print(f"Query: '{q}'")
        print(f"Search type: {search_type}")
        print(f"No cache: {no_cache}")
        if source_list:
            print(f"Filters: sources={source_list}, doc_type={doc_type}, time={time}, author_id={author_id}")
        else:
            print(f"Filters: source={final_source}, doc_type={doc_type}, time={time}, author_id={author_id}")
        
        # Convert time filter to date range
        start_date = None
        end_date = None
        if time and time != "anytime":
            from retrieval.date_utils import get_date_range_for_filter
            start_date, end_date = get_date_range_for_filter(time)
        
        # Build search filters - use sources list if available, otherwise use single source
        filters = SearchFilters(
            org_id=org_id,
            source=final_source if not source_list else None,
            sources=source_list,
            doc_type=doc_type,
            author_id=author_id,
            connector_id=connector_id,
            min_score=min_score,
            start_date=start_date,
            end_date=end_date
        )
        
        # Perform search based on type (with cache bypass if requested)
        use_cache = not no_cache
        if search_type == "keyword":
            results = keyword_search(q, filters, top_k=limit, use_cache=use_cache)
        elif search_type == "semantic":
            results = semantic_search(q, filters, top_k=limit, use_cache=use_cache)
        else:  # hybrid
            results = hybrid_search(
                q,
                filters,
                top_k=limit,
                keyword_weight=keyword_weight,
                semantic_weight=semantic_weight,
                use_cache=use_cache
            )
        
        print(f"Results found: {len(results)}")
        print(f"=======================\n")
        
        # Serialize results - document is already a dict, not a MongoDB document
        # No need to serialize as it's already in the correct format
        
        # Generate AI answer from search results
        ai_answer = None
        try:
            from retrieval.ai_answer import generate_ai_answer
            ai_answer = generate_ai_answer(q, results)
        except Exception as e:
            print(f"Error generating AI answer: {e}")
            # Continue without AI answer - retrieval results will still be returned
        
        return {
            "success": True,
            "data": results,
            "query": q,
            "search_type": search_type,
            "total": len(results),
            "ai_answer": ai_answer,  # Include AI-generated answer
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail={
                "success": False,
                "error": str(e),
            }
        )


@app.get("/api/documents/{document_id}")
async def get_document(document_id: str):
    """Get a single document by ID"""
    try:
        db = get_database()
        collection = db.documents
        
        if not ObjectId.is_valid(document_id):
            raise HTTPException(status_code=400, detail="Invalid document ID")
        
        document = collection.find_one({"_id": ObjectId(document_id)})
        
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        serialize_document(document)
        
        return {
            "success": True,
            "data": document,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={
                "success": False,
                "error": str(e),
            }
        )


@app.post("/api/documents")
async def create_document(document: DocumentCreate):
    """Create a new document"""
    try:
        db = get_database()
        collection = db.documents
        
        # Set timestamps if not provided
        now = datetime.utcnow()
        doc_dict = document.model_dump()
        
        if not doc_dict.get("created_at"):
            doc_dict["created_at"] = now
        if not doc_dict.get("updated_at"):
            doc_dict["updated_at"] = now
        if not doc_dict.get("indexed_at"):
            doc_dict["indexed_at"] = now
        if not doc_dict.get("embedding_updated_at"):
            doc_dict["embedding_updated_at"] = now
        if not doc_dict.get("permissions"):
            doc_dict["permissions"] = {"allow": [], "deny": []}
        
        # Set is_fetched and is_indexed flags
        if "is_fetched" not in doc_dict:
            doc_dict["is_fetched"] = True
        if "is_indexed" not in doc_dict:
            doc_dict["is_indexed"] = False
        
        # Insert document
        result = collection.insert_one(doc_dict)
        
        # Get created document
        created_doc = collection.find_one({"_id": result.inserted_id})
        serialize_document(created_doc)
        
        return {
            "success": True,
            "data": created_doc,
        }, 201
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={
                "success": False,
                "error": str(e),
            }
        )


# ==================== CONNECTOR ENDPOINTS ====================

@app.get("/api/connectors")
async def list_connectors(org_id: str = Query(..., description="Organization ID")):
    """List all connectors for an organization"""
    try:
        connectors = get_connectors_by_org(org_id)
        for conn in connectors:
            serialize_document(conn)
        return {
            "success": True,
            "data": connectors
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


@app.get("/api/connectors/{connector_id}")
async def get_connector_endpoint(connector_id: str):
    """Get a single connector"""
    try:
        connector = get_connector(connector_id)
        if not connector:
            raise HTTPException(status_code=404, detail="Connector not found")
        serialize_document(connector)
        return {
            "success": True,
            "data": connector
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


@app.post("/api/connectors")
async def create_connector_endpoint(connector_data: ConnectorCreate):
    """Create a new connector"""
    try:
        connector_id = f"conn_{connector_data.source}_{uuid.uuid4().hex[:12]}"
        
        # Get connector info
        connector = create_connector(
            source=connector_data.source,
            connector_id=connector_id,
            org_id=connector_data.org_id,
            config=connector_data.config
        )
        
        # Create connector record
        connector_model = Connector(
            connector_id=connector_id,
            org_id=connector_data.org_id,
            source=connector_data.source,
            name=connector_data.source.replace("-", " ").title(),
            description=f"{connector_data.source} connector",
            status=ConnectorStatus.DISCONNECTED,
            config=connector_data.config
        )
        
        create_connector_storage(connector_model)
        
        return {
            "success": True,
            "data": {
                "connector_id": connector_id,
                "source": connector_data.source,
                "org_id": connector_data.org_id
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


@app.get("/api/connectors/{connector_id}/oauth")
async def initiate_oauth(connector_id: str, request: Request, redirect_uri: str = Query(...)):
    """Initiate OAuth flow for a connector"""
    try:
        connector_data = get_connector(connector_id)
        if not connector_data:
            raise HTTPException(status_code=404, detail="Connector not found")
        
        connector = create_connector(
            source=connector_data['source'],
            connector_id=connector_id,
            org_id=connector_data['org_id'],
            config=connector_data.get('config', {})
        )
        
        # Nango redirects to our backend callback, which then redirects to frontend
        backend_callback = f"{request.base_url}api/connectors/oauth/callback"
        state = f"{connector_id}:{redirect_uri}"
        auth_url = connector.get_oauth_url(backend_callback, state)
        
        return {
            "success": True,
            "auth_url": auth_url,
            "state": state
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


@app.post("/api/connectors/{connector_id}/verify")
async def verify_connector(connector_id: str):
    """Verify and update connector status after frontend OAuth"""
    try:
        connector_data = get_connector(connector_id)
        if not connector_data:
            raise HTTPException(status_code=404, detail="Connector not found")
        
        # Determine provider based on source
        source = connector_data.get('source', '')
        provider_map = {
            'google-drive': 'google',
            'google-calendar': 'google',
            'gmail': 'google',
            'notion': 'notion',
            'github': 'github-app',
        }
        provider = provider_map.get(source, source)
        
        # Verify connection exists in Nango
        from connectors.nango import get_nango_connection
        try:
            print(f"Verifying {source} connector {connector_id} with provider {provider}")
            nango_connection = get_nango_connection(provider, connector_id)
            # Connection exists, mark as connected
            update_connector_status(connector_id, ConnectorStatus.CONNECTED)
            print(f"✓ Connector {connector_id} verified and marked as connected")
            return {
                "success": True,
                "status": "connected",
                "connection_id": connector_id
            }
        except Exception as e:
            # Connection might not be ready yet
            print(f"✗ Failed to verify connector {connector_id}: {e}")
            return {
                "success": False,
                "error": f"Connection not found in Nango: {str(e)}"
            }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


@app.get("/api/connectors/oauth/callback")
async def oauth_callback(
    connection_id: Optional[str] = Query(None),
    code: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    error: Optional[str] = Query(None)
):
    """Handle OAuth callback from Nango (fallback for direct redirects)"""
    try:
        if error:
            # Extract redirect_uri from state if present
            redirect_uri = "http://localhost:3000/connectors"
            if state:
                parts = state.split(":", 1)
                if len(parts) == 2:
                    redirect_uri = parts[1]
            return RedirectResponse(url=f"{redirect_uri}?error={error}")
        
        # Nango returns connection_id directly, or we parse from state
        if not connection_id and state:
            parts = state.split(":", 1)
            if len(parts) == 2:
                connection_id = parts[0]
        
        if not connection_id:
            raise HTTPException(status_code=400, detail="Missing connection_id")
        
        # Get redirect_uri from state
        redirect_uri = "http://localhost:3000/connectors"
        if state:
            parts = state.split(":", 1)
            if len(parts) == 2:
                redirect_uri = parts[1]
        
        # Find connector by connection_id (which matches connector_id in our system)
        connector_data = get_connector(connection_id)
        if not connector_data:
            raise HTTPException(status_code=404, detail="Connector not found")
        
        # Verify connection exists in Nango
        from connectors.nango import get_nango_connection
        try:
            nango_connection = get_nango_connection("google", connection_id)
            # Connection exists, mark as connected
            update_connector_status(connection_id, ConnectorStatus.CONNECTED)
        except Exception as e:
            # Connection might not be ready yet, but mark as connected anyway
            # Nango will have the connection after OAuth completes
            update_connector_status(connection_id, ConnectorStatus.CONNECTED)
        
        # Redirect to frontend
        frontend_redirect = f"{redirect_uri}?success=true&connector_id={connection_id}"
        return RedirectResponse(url=frontend_redirect)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


def run_sync_in_background(connector_id: str):
    """Run sync in background thread - allows concurrent syncs"""
    try:
        from connectors.sync import sync_connector
        result = sync_connector(connector_id)
        print(f"Sync completed for {connector_id}: {result}")
    except Exception as e:
        # Ensure status is updated even on error
        from connectors.storage import update_connector_status
        from connectors.models import ConnectorStatus
        update_connector_status(connector_id, ConnectorStatus.ERROR, str(e))
        print(f"Error in background sync for {connector_id}: {e}")
        import traceback
        traceback.print_exc()


@app.post("/api/connectors/{connector_id}/sync")
async def sync_connector_endpoint(connector_id: str, background_tasks: BackgroundTasks):
    """Trigger sync for a connector - runs in background to allow concurrent syncs"""
    # Check if already syncing
    connector_data = get_connector(connector_id)
    if not connector_data:
        raise HTTPException(status_code=404, detail="Connector not found")
    
    if connector_data.get('status') == ConnectorStatus.SYNCING.value:
        return {
            "success": False,
            "data": {"status": "already_syncing", "connector_id": connector_id},
            "message": "Sync already in progress for this connector"
        }
    
    # Set status to SYNCING immediately
    update_connector_status(connector_id, ConnectorStatus.SYNCING)
    
    # Add sync to background tasks - this allows concurrent syncs
    # Each connector can sync in parallel without blocking
    background_tasks.add_task(run_sync_in_background, connector_id)
    
    # Return immediately - sync is running in background
    return {
        "success": True,
        "data": {
            "status": "syncing",
            "connector_id": connector_id,
            "message": "Sync started in background"
        }
    }


@app.delete("/api/connectors/{connector_id}")
async def delete_connector_endpoint(connector_id: str):
    """Delete a connector"""
    try:
        deleted = delete_connector(connector_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Connector not found")
        return {
            "success": True,
            "message": "Connector deleted"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


@app.get("/api/connectors/available")
async def get_available_connectors_endpoint():
    """Get list of available connector types"""
    return {
        "success": True,
        "data": get_available_connectors()
    }


# ==================== RELATIONSHIP ENDPOINTS ====================

@app.get("/api/relationships/thread/{thread_id}")
async def get_thread_context(
    thread_id: str,
    source: str = Query(..., description="Source system (e.g., 'slack')"),
    limit: int = Query(50, ge=1, le=100)
):
    """Get all documents in a thread/conversation"""
    try:
        from retrieval.relationships import get_thread_context
        documents = get_thread_context(thread_id, source, limit)
        return {
            "success": True,
            "data": documents,
            "count": len(documents)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail={"success": False, "error": str(e)})


@app.get("/api/relationships/channel/{channel_id}")
async def get_channel_context(
    channel_id: str,
    source: str = Query(..., description="Source system (e.g., 'slack')"),
    limit: int = Query(50, ge=1, le=100)
):
    """Get recent documents in a channel/container"""
    try:
        from retrieval.relationships import get_channel_context
        documents = get_channel_context(channel_id, source, limit)
        return {
            "success": True,
            "data": documents,
            "count": len(documents)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail={"success": False, "error": str(e)})


@app.get("/api/stats")
async def get_stats(org_id: Optional[str] = Query(None)):
    """Get database statistics: document count and chunk count
    
    Returns total counts from the database:
    - total_documents: Count of all documents in the documents collection (excluding deleted)
    - total_chunks: Count of all chunks in the chunks collection
    - documents_by_source: Count of documents grouped by source
    
    If org_id is provided, filters by that org_id.
    """
    try:
        db = get_database()
        documents_collection = db.documents
        chunks_collection = db.chunks
        
        # Build query for documents - always exclude deleted
        doc_query = {"is_deleted": False}
        if org_id:
            doc_query["org_id"] = org_id
        
        # Build query for chunks
        chunk_query = {}
        if org_id:
            chunk_query["org_id"] = org_id
        
        # Get counts - these represent:
        # - total_documents: All documents fetched (from documents collection)
        # - total_chunks: All chunks indexed (from chunks collection)
        total_documents = documents_collection.count_documents(doc_query)
        total_chunks = chunks_collection.count_documents(chunk_query)
        
        # Get document counts by source
        # Use distinct to get all unique sources, then count each
        source_counts = {}
        try:
            # Get all unique sources
            distinct_sources = documents_collection.distinct("source", doc_query)
            # Count documents for each source
            for source in distinct_sources:
                if source:  # Skip None/null sources
                    count = documents_collection.count_documents({**doc_query, "source": source})
                    if count > 0:
                        source_counts[str(source)] = count
        except Exception as e:
            print(f"Warning: Could not get document counts by source: {e}")
            import traceback
            traceback.print_exc()
            # Fallback: count manually for each known source
            known_sources = ["slack", "gmail", "github", "google-calendar", "linear", "notion", "google-drive", "google-meet"]
            for source in known_sources:
                count = documents_collection.count_documents({**doc_query, "source": source})
                if count > 0:
                    source_counts[source] = count
        
        return {
            "success": True,
            "data": {
                "total_documents": total_documents,
                "total_chunks": total_chunks,
                "documents_by_source": source_counts,
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"success": False, "error": str(e)}
        )


@app.get("/api/relationships/document/{document_id}")
async def get_related_documents(document_id: str):
    """Get parent, siblings, and children of a document"""
    try:
        from retrieval.relationships import get_related_documents
        relationships = get_related_documents(document_id)
        return {
            "success": True,
            "data": relationships
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail={"success": False, "error": str(e)})


# ==================== INDEXING ENDPOINTS ====================

@app.post("/api/index/documents")
async def index_documents_endpoint(
    org_id: Optional[str] = Query(None),
    connector_id: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    limit: Optional[int] = Query(None),
    chunk_size: int = Query(1000, ge=100, le=5000),
    chunk_overlap: int = Query(200, ge=0, le=1000),
    force_reindex: bool = Query(False),
):
    """
    Index documents - chunk them and generate embeddings.
    
    Finds documents that need indexing (is_fetched=True, is_indexed=False)
    and indexes them in batches.
    """
    try:
        from indexing.indexer import index_documents
        
        result = index_documents(
            org_id=org_id,
            connector_id=connector_id,
            source=source,
            limit=limit,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            force_reindex=force_reindex
        )
        
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail={
                "success": False,
                "error": str(e)
            }
        )


@app.post("/api/index/document/{document_id}")
async def index_document_endpoint(
    document_id: str,
    chunk_size: int = Query(1000, ge=100, le=5000),
    chunk_overlap: int = Query(200, ge=0, le=1000),
    force_reindex: bool = Query(False),
):
    """
    Index a single document by ID.
    
    Chunks the document and generates embeddings for each chunk.
    """
    try:
        from indexing.indexer import index_document
        
        result = index_document(
            document_id=document_id,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            force_reindex=force_reindex
        )
        
        if result["status"] == "error":
            raise HTTPException(
                status_code=400,
                detail={
                    "success": False,
                    "error": result.get("error", "Unknown error")
                }
            )
        
        return {
            "success": True,
            "data": result
        }
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail={
                "success": False,
                "error": str(e)
            }
        )


@app.post("/api/index/reindex/{document_id}")
async def reindex_document_endpoint(document_id: str):
    """
    Re-index a document (delete old chunks and create new ones).
    """
    try:
        from indexing.indexer import reindex_document
        
        result = reindex_document(document_id)
        
        if result["status"] == "error":
            raise HTTPException(
                status_code=400,
                detail={
                    "success": False,
                    "error": result.get("error", "Unknown error")
                }
            )
        
        return {
            "success": True,
            "data": result
        }
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail={
                "success": False,
                "error": str(e)
            }
        )


if __name__ == "__main__":
    import uvicorn
    # Use PORT environment variable if available (for Render), otherwise default to 8000
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)

