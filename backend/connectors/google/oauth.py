"""
Google OAuth utilities using Nango
"""
from connectors.nango import (
    get_nango_oauth_url,
    exchange_nango_code,
    get_nango_access_token,
    refresh_nango_token
)
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from typing import Dict, Any, Optional, List


# Google OAuth scopes
GOOGLE_DRIVE_SCOPES = [
    'https://www.googleapis.com/auth/drive.readonly',
    'https://www.googleapis.com/auth/drive.metadata.readonly'
]

GOOGLE_CALENDAR_SCOPES = [
    'https://www.googleapis.com/auth/calendar.readonly'
]

GMAIL_SCOPES = [
    'https://www.googleapis.com/auth/gmail.readonly'
]

ALL_GOOGLE_SCOPES = GOOGLE_DRIVE_SCOPES + GOOGLE_CALENDAR_SCOPES + GMAIL_SCOPES


def get_google_oauth_url(scopes: List[str], redirect_uri: str, connection_id: str, state: Optional[str] = None) -> str:
    """Generate Google OAuth authorization URL via Nango"""
    return get_nango_oauth_url(
        provider="google",
        connection_id=connection_id,
        redirect_uri=redirect_uri,
        scopes=scopes
    )


def exchange_google_code(code: str, connection_id: str) -> Dict[str, Any]:
    """Exchange OAuth code for tokens via Nango"""
    result = exchange_nango_code("google", code, connection_id)
    
    # Nango returns connection info, extract token data
    credentials = result.get("credentials", {})
    
    return {
        "access_token": credentials.get("access_token", ""),
        "refresh_token": credentials.get("refresh_token"),
        "expiry": credentials.get("expires_at"),
        "connection_id": connection_id
    }


def refresh_google_token(connection_id: str) -> Dict[str, Any]:
    """Refresh Google access token via Nango"""
    result = refresh_nango_token("google", connection_id)
    credentials = result.get("credentials", {})
    
    return {
        "access_token": credentials.get("access_token", ""),
        "expiry": credentials.get("expires_at")
    }


def get_google_service(service_name: str, version: str, connection_id: str, scopes: List[str]):
    """Get Google API service instance using Nango connection"""
    access_token = get_nango_access_token("google", connection_id)
    
    creds = Credentials(
        token=access_token,
        scopes=scopes
    )
    return build(service_name, version, credentials=creds)

