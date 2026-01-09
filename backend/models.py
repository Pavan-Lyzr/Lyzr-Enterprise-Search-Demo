from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime


class Permissions(BaseModel):
    allow: List[str] = Field(default_factory=list)
    deny: List[str] = Field(default_factory=list)


class DocumentMetadata(BaseModel):
    channel_id: Optional[str] = None
    channel_name: Optional[str] = None
    channel_type: Optional[str] = None
    user_id: Optional[str] = None
    thread_ts: Optional[str] = None
    title: Optional[str] = None
    doc_type: Optional[str] = None
    parent_id: Optional[str] = None
    author_name: Optional[str] = None
    author_email: Optional[str] = None
    raw_text: Optional[str] = None
    # Allow additional fields
    extra: Dict[str, Any] = Field(default_factory=dict)


class Document(BaseModel):
    schema_version: str
    connector_id: str
    org_id: str
    source: str
    remote_id: str
    parent_id: str
    doc_type: str
    title: str
    content_blob: str
    url: str
    author_id: str
    author_email: Optional[str] = None
    author_name: str
    created_at: datetime
    updated_at: datetime
    indexed_at: datetime
    permissions: Permissions
    embedding_model: str
    embedding_updated_at: datetime
    is_deleted: bool = False
    is_fetched: bool = True  # Document has been fetched from source
    is_indexed: bool = False  # Document has been indexed for search (will be updated later)
    # Relationship fields for parent-child connections
    thread_id: Optional[str] = None  # Thread/conversation ID (e.g., Slack thread timestamp)
    conversation_id: Optional[str] = None  # Higher-level conversation grouping
    hierarchy_level: int = 0  # 0=root, 1=reply, 2=reply-to-reply, etc.
    is_thread_root: bool = False  # True if this is the root message of a thread
    reply_count: int = 0  # Number of replies (for thread roots)
    metadata: Dict[str, Any] = Field(default_factory=dict)
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class DocumentCreate(BaseModel):
    schema_version: str
    connector_id: str
    org_id: str
    source: str
    remote_id: str
    parent_id: str
    doc_type: str
    title: str
    content_blob: str
    url: str
    author_id: str
    author_email: Optional[str] = None
    author_name: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    indexed_at: Optional[datetime] = None
    permissions: Optional[Permissions] = None
    embedding_model: str
    embedding_updated_at: Optional[datetime] = None
    is_deleted: bool = False
    is_fetched: bool = True  # Document has been fetched from source
    is_indexed: bool = False  # Document has been indexed for search (will be updated later)
    # Relationship fields for parent-child connections
    thread_id: Optional[str] = None
    conversation_id: Optional[str] = None
    hierarchy_level: int = 0
    is_thread_root: bool = False
    reply_count: int = 0
    metadata: Dict[str, Any] = Field(default_factory=dict)


class DocumentQuery(BaseModel):
    org_id: Optional[str] = None
    source: Optional[str] = None
    doc_type: Optional[str] = None
    is_deleted: Optional[bool] = None
    limit: int = 100
    skip: int = 0

