"""
Storage layer for connectors - MongoDB operations
"""
from utils.db import get_database
from connectors.models import Connector, ConnectorStatus
from typing import Optional, List
from datetime import datetime
from bson import ObjectId


def get_connector_collection():
    """Get the connectors collection"""
    db = get_database()
    return db.connectors


def create_connector(connector: Connector) -> str:
    """Create a new connector"""
    collection = get_connector_collection()
    doc = connector.model_dump()
    result = collection.insert_one(doc)
    return str(result.inserted_id)


def get_connector(connector_id: str) -> Optional[dict]:
    """Get connector by ID"""
    collection = get_connector_collection()
    return collection.find_one({"connector_id": connector_id})


def get_connectors_by_org(org_id: str) -> List[dict]:
    """Get all connectors for an organization"""
    collection = get_connector_collection()
    return list(collection.find({"org_id": org_id}))


def get_connector_by_source(org_id: str, source: str) -> Optional[dict]:
    """Get connector by org_id and source"""
    collection = get_connector_collection()
    return collection.find_one({"org_id": org_id, "source": source})


def update_connector(connector_id: str, updates: dict) -> bool:
    """Update connector"""
    collection = get_connector_collection()
    updates["updated_at"] = datetime.utcnow()
    result = collection.update_one(
        {"connector_id": connector_id},
        {"$set": updates}
    )
    return result.modified_count > 0


def update_connector_tokens(connector_id: str, access_token: str, refresh_token: Optional[str] = None, expires_at: Optional[datetime] = None) -> bool:
    """Update connector OAuth tokens"""
    updates = {
        "access_token": access_token,
        "updated_at": datetime.utcnow()
    }
    if refresh_token:
        updates["refresh_token"] = refresh_token
    if expires_at:
        updates["token_expires_at"] = expires_at
    return update_connector(connector_id, updates)


def update_connector_status(connector_id: str, status: ConnectorStatus, error: Optional[str] = None) -> bool:
    """Update connector status"""
    updates = {
        "status": status.value,
        "updated_at": datetime.utcnow()
    }
    if error:
        updates["last_sync_error"] = error
    return update_connector(connector_id, updates)


def update_sync_stats(connector_id: str, documents_fetched: int, documents_indexed: int = 0, error: Optional[str] = None) -> bool:
    """Update sync statistics"""
    updates = {
        "documents_fetched": documents_fetched,
        "documents_indexed": documents_indexed,  # Keep at 0 for now, will be updated during indexing step
        "last_sync_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    if error:
        updates["last_sync_error"] = error
        updates["status"] = ConnectorStatus.ERROR.value
    else:
        updates["status"] = ConnectorStatus.CONNECTED.value
    return update_connector(connector_id, updates)


def delete_connector(connector_id: str) -> bool:
    """Delete a connector"""
    collection = get_connector_collection()
    result = collection.delete_one({"connector_id": connector_id})
    return result.deleted_count > 0

