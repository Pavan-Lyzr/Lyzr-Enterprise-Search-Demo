"""
Nango OAuth utilities
Nango is an OAuth proxy service that simplifies OAuth flows
"""
import os
import requests
from typing import Dict, Any, Optional


NANGO_SECRET_KEY = os.getenv("NANGO_SECRET_KEY")
NANGO_BASE_URL = os.getenv("NANGO_BASE_URL", "https://lyzr-nango.erzn1h.easypanel.host")

if not NANGO_SECRET_KEY:
    raise ValueError("NANGO_SECRET_KEY environment variable must be set")


def get_nango_headers() -> Dict[str, str]:
    """Get headers for Nango API requests"""
    return {
        "Authorization": f"Bearer {NANGO_SECRET_KEY}",
        "Content-Type": "application/json"
    }


def get_nango_oauth_url(provider: str, connection_id: str, redirect_uri: str, scopes: Optional[list] = None) -> str:
    """
    Get OAuth URL from Nango
    provider: e.g., 'google', 'slack', etc.
    connection_id: unique identifier for this connection
    """
    url = f"{NANGO_BASE_URL}/oauth/{provider}"
    
    params = {
        "connection_id": connection_id,
        "redirect_uri": redirect_uri,
    }
    
    if scopes:
        params["scopes"] = ",".join(scopes)
    
    # Build URL with params
    param_str = "&".join([f"{k}={v}" for k, v in params.items()])
    return f"{url}?{param_str}"


def exchange_nango_code(provider: str, code: str, connection_id: str) -> Dict[str, Any]:
    """Exchange OAuth code for tokens via Nango"""
    # Nango handles the callback automatically, but we can verify the connection
    # The actual token exchange happens server-side in Nango
    # We just need to verify the connection exists
    return get_nango_connection(provider, connection_id)


def get_nango_connection(provider: str, connection_id: str) -> Dict[str, Any]:
    """Get connection details from Nango"""
    url = f"{NANGO_BASE_URL}/connection/{connection_id}"
    
    params = {"provider_config_key": provider}
    
    response = requests.get(
        url,
        headers=get_nango_headers(),
        params=params
    )
    
    response.raise_for_status()
    return response.json()


def get_nango_access_token(provider: str, connection_id: str) -> str:
    """Get access token for a Nango connection"""
    try:
        connection = get_nango_connection(provider, connection_id)
        credentials = connection.get("credentials", {})
        access_token = credentials.get("access_token", "")
        
        if not access_token:
            print(f"Warning: No access_token in Nango connection for {provider}/{connection_id}")
            print(f"Connection data: {connection}")
        
        return access_token
    except Exception as e:
        print(f"Error getting access token from Nango: {e}")
        raise


def refresh_nango_token(provider: str, connection_id: str) -> Dict[str, Any]:
    """Refresh access token via Nango"""
    url = f"{NANGO_BASE_URL}/connection/{connection_id}/token"
    
    params = {"provider_config_key": provider}
    
    response = requests.post(
        url,
        headers=get_nango_headers(),
        params=params
    )
    
    response.raise_for_status()
    return response.json()

