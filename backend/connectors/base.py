"""
Base connector interface and abstract class
All connectors must implement this interface
"""
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from datetime import datetime


class BaseConnector(ABC):
    """Abstract base class for all connectors"""
    
    def __init__(self, connector_id: str, org_id: str, config: Dict[str, Any]):
        self.connector_id = connector_id
        self.org_id = org_id
        self.config = config
        self.source = self.get_source_name()
    
    @abstractmethod
    def get_source_name(self) -> str:
        """Return the source name (e.g., 'gmail', 'google-drive', 'google-calendar')"""
        pass
    
    @abstractmethod
    def get_oauth_url(self, redirect_uri: str, state: Optional[str] = None) -> str:
        """Generate OAuth authorization URL"""
        pass
    
    @abstractmethod
    def exchange_code_for_token(self, code: str, redirect_uri: str) -> Dict[str, Any]:
        """Exchange OAuth code for access token"""
        pass
    
    @abstractmethod
    def refresh_token(self, refresh_token: str) -> Dict[str, Any]:
        """Refresh access token using refresh token"""
        pass
    
    @abstractmethod
    def fetch_documents(self, access_token: str, since: Optional[datetime] = None) -> List[Dict[str, Any]]:
        """
        Fetch documents from the source
        Returns list of documents in canonical schema format
        """
        pass
    
    def to_canonical_schema(self, raw_doc: Dict[str, Any], **kwargs) -> Dict[str, Any]:
        """
        Convert raw document from source to canonical schema
        Only includes data that comes from the API, extra fields go to metadata
        """
        # Start with required fields
        doc = {
            "schema_version": "1.0.0",
            "connector_id": self.connector_id,
            "org_id": self.org_id,
            "source": self.source,
            "is_deleted": False,
        }
        
        # Add fields only if provided
        if "remote_id" in kwargs:
            doc["remote_id"] = kwargs["remote_id"]
        if "parent_id" in kwargs:
            doc["parent_id"] = kwargs["parent_id"]
        if "doc_type" in kwargs:
            doc["doc_type"] = kwargs["doc_type"]
        if "title" in kwargs:
            doc["title"] = kwargs["title"]
        if "content_blob" in kwargs:
            doc["content_blob"] = kwargs["content_blob"]
        if "url" in kwargs:
            doc["url"] = kwargs["url"]
        if "author_id" in kwargs:
            doc["author_id"] = kwargs["author_id"]
        if "author_email" in kwargs:
            doc["author_email"] = kwargs["author_email"]
        if "author_name" in kwargs:
            doc["author_name"] = kwargs["author_name"]
        if "created_at" in kwargs:
            doc["created_at"] = kwargs["created_at"]
        if "updated_at" in kwargs:
            doc["updated_at"] = kwargs["updated_at"]
        
        # Always set indexed_at to current time
        doc["indexed_at"] = datetime.utcnow()
        
        # Permissions - only if provided, otherwise default
        if "permissions" in kwargs:
            doc["permissions"] = kwargs["permissions"]
        else:
            doc["permissions"] = {
                "allow": [f"org:{self.org_id}"],
                "deny": []
            }
        
        # Metadata - merge any extra fields here
        metadata = kwargs.get("metadata", {})
        # Add any extra kwargs that don't match schema fields to metadata
        schema_fields = {
            "remote_id", "parent_id", "doc_type", "title", "content_blob", 
            "url", "author_id", "author_email", "author_name", 
            "created_at", "updated_at", "permissions", "metadata"
        }
        for key, value in kwargs.items():
            if key not in schema_fields and value is not None:
                metadata[key] = value
        
        doc["metadata"] = metadata
        
        return doc

