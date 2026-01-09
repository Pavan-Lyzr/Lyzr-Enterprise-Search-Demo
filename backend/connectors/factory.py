"""
Connector factory - creates connector instances based on source type
"""
from connectors.base import BaseConnector
from connectors.google.calendar import GoogleCalendarConnector
from connectors.google.drive import GoogleDriveConnector
from connectors.google.gmail import GmailConnector
from connectors.notion import NotionConnector
from connectors.github import GitHubConnector
from typing import Dict, Any


_CONNECTOR_CLASSES: Dict[str, type] = {
    "google-calendar": GoogleCalendarConnector,
    "google-drive": GoogleDriveConnector,
    "gmail": GmailConnector,
    "notion": NotionConnector,
    "github": GitHubConnector,
}


def create_connector(source: str, connector_id: str, org_id: str, config: Dict[str, Any]) -> BaseConnector:
    """Create a connector instance based on source type"""
    connector_class = _CONNECTOR_CLASSES.get(source)
    if not connector_class:
        raise ValueError(f"Unknown connector source: {source}")
    
    return connector_class(connector_id, org_id, config)


def get_available_connectors() -> list:
    """Get list of available connector sources"""
    return list(_CONNECTOR_CLASSES.keys())

