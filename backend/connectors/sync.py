"""
Sync job runner for connectors
"""
from connectors.factory import create_connector
from connectors.storage import (
    get_connector,
    update_connector_status,
    update_sync_stats
)
from connectors.models import ConnectorStatus
from utils.db import get_database
from datetime import datetime
from typing import Optional


def sync_connector(connector_id: str) -> dict:
    """Sync a single connector - fetch and store documents"""
    try:
        print(f"\n{'='*60}")
        print(f"Starting sync for connector: {connector_id}")
        print(f"{'='*60}")
        
        # Get connector from storage
        connector_data = get_connector(connector_id)
        if not connector_data:
            raise ValueError(f"Connector {connector_id} not found")
        
        source = connector_data.get('source', 'unknown')
        print(f"Connector source: {source}")
        
        # Status is already set to SYNCING by the endpoint before calling this
        # So we don't need to check or set it here
        
        # Create connector instance
        connector = create_connector(
            source=source,
            connector_id=connector_id,
            org_id=connector_data['org_id'],
            config=connector_data.get('config', {})
        )
        
        # With Nango, we use connection_id instead of access_token
        # Nango handles token refresh automatically
        connection_id = connector_id
        
        # Get last sync time
        last_sync = connector_data.get('last_sync_at')
        since = None
        if last_sync:
            since = datetime.fromisoformat(last_sync) if isinstance(last_sync, str) else last_sync
            print(f"Last sync: {last_sync}, using incremental sync")
        else:
            print("No previous sync, doing full sync")
        
        # Fetch documents (pass connection_id as access_token for compatibility)
        # The connector will use Nango to get the actual token
        print(f"Fetching documents from {source}...")
        documents = connector.fetch_documents(connection_id, since=since)
        print(f"Fetched {len(documents)} documents from {source}")
        
        # Store documents in MongoDB
        db = get_database()
        collection = db.documents
        
        stored_count = 0
        for doc in documents:
            try:
                # Set is_fetched=True for all documents being stored
                doc['is_fetched'] = True
                doc['is_indexed'] = False  # Will be updated during indexing step
                
                # Check if document already exists (by connector_id + remote_id)
                existing = collection.find_one({
                    "connector_id": connector_id,
                    "remote_id": doc['remote_id']
                })
                
                if existing:
                    # Update existing document
                    doc['updated_at'] = datetime.utcnow()
                    doc['indexed_at'] = datetime.utcnow()
                    # Preserve is_indexed if it was already set
                    if existing.get('is_indexed'):
                        doc['is_indexed'] = existing.get('is_indexed', False)
                    collection.update_one(
                        {"_id": existing['_id']},
                        {"$set": doc}
                    )
                else:
                    # Insert new document
                    collection.insert_one(doc)
                
                stored_count += 1
            except Exception as e:
                print(f"Error storing document: {e}")
                continue
        
        # Update sync stats based on is_fetched and is_indexed flags
        documents_fetched_count = collection.count_documents({
            "connector_id": connector_id,
            "is_fetched": True
        })
        documents_indexed_count = collection.count_documents({
            "connector_id": connector_id,
            "is_indexed": True
        })
        # Update stats based on actual document flags
        update_sync_stats(connector_id, documents_fetched=documents_fetched_count, documents_indexed=documents_indexed_count)
        
        print(f"✓ Sync complete for {connector_id}:")
        print(f"  - Documents fetched this sync: {len(documents)}")
        print(f"  - Documents stored: {stored_count}")
        print(f"  - Total documents in DB: {documents_fetched_count}")
        print(f"  - Documents indexed: {documents_indexed_count}")
        print(f"{'='*60}\n")
        
        return {
            "status": "success",
            "connector_id": connector_id,
            "documents_fetched": len(documents),
            "documents_stored": stored_count,
            "total_documents": documents_fetched_count,
            "documents_indexed": documents_indexed_count
        }
        
    except Exception as e:
        error_msg = str(e)
        print(f"\n✗ Sync failed for {connector_id}: {error_msg}")
        import traceback
        traceback.print_exc()
        print(f"{'='*60}\n")
        update_connector_status(connector_id, ConnectorStatus.ERROR, error_msg)
        return {
            "status": "error",
            "connector_id": connector_id,
            "error": error_msg
        }

