"""
Models for connector storage and management
"""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from datetime import datetime
from enum import Enum


class ConnectorStatus(str, Enum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    SYNCING = "syncing"
    ERROR = "error"


class Connector(BaseModel):
    """Connector configuration and status"""
    connector_id: str
    org_id: str
    source: str  # e.g., "gmail", "google-drive", "google-calendar"
    name: str
    description: str
    status: ConnectorStatus = ConnectorStatus.DISCONNECTED
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    config: Dict[str, Any] = Field(default_factory=dict)
    documents_fetched: int = 0  # Documents fetched from source
    documents_indexed: int = 0  # Documents indexed (for search) - will be updated later
    last_sync_at: Optional[datetime] = None
    last_sync_error: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class ConnectorCreate(BaseModel):
    """Request model for creating a connector"""
    source: str
    org_id: str
    config: Dict[str, Any] = Field(default_factory=dict)


class OAuthCallback(BaseModel):
    """OAuth callback data"""
    code: str
    state: Optional[str] = None
    error: Optional[str] = None

