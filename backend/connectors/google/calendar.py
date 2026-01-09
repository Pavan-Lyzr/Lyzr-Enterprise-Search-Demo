"""
Google Calendar connector - matches prototype filtering and parsing
"""
from connectors.base import BaseConnector
from connectors.google.oauth import (
    get_google_oauth_url, 
    exchange_google_code, 
    refresh_google_token,
    get_google_service,
    GOOGLE_CALENDAR_SCOPES
)
from connectors.nango import get_nango_access_token, NANGO_BASE_URL, get_nango_headers
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import requests


class GoogleCalendarConnector(BaseConnector):
    """Google Calendar connector implementation"""
    
    def get_source_name(self) -> str:
        return "google-calendar"
    
    def get_oauth_url(self, redirect_uri: str, state: Optional[str] = None) -> str:
        # Use connector_id as connection_id for Nango
        connection_id = self.connector_id
        return get_google_oauth_url(GOOGLE_CALENDAR_SCOPES, redirect_uri, connection_id, state)
    
    def exchange_code_for_token(self, code: str, redirect_uri: str) -> Dict[str, Any]:
        # Use connector_id as connection_id for Nango
        connection_id = self.connector_id
        return exchange_google_code(code, connection_id)
    
    def refresh_token(self, refresh_token: str) -> Dict[str, Any]:
        # Nango handles refresh, just use connection_id
        connection_id = self.connector_id
        return refresh_google_token(connection_id)
    
    def fetch_documents(self, access_token: str, since: Optional[datetime] = None) -> List[Dict[str, Any]]:
        """Fetch calendar events as documents - matches prototype logic"""
        try:
            connection_id = self.connector_id
            url = f"{NANGO_BASE_URL}/proxy/calendar/v3/calendars/primary/events"
            
            # Set time range - matches prototype
            time_min = (datetime.utcnow() - timedelta(days=30)).isoformat() + "Z"
            time_max = (datetime.utcnow() + timedelta(days=30)).isoformat() + "Z"
            
            if since:
                time_min = since.isoformat() + "Z"
            
            params = {
                "singleEvents": "true",
                "orderBy": "startTime",
                "timeMin": time_min,
                "timeMax": time_max,
                "maxResults": 50
            }
            
            # Get events via Nango proxy
            headers = get_nango_headers()
            headers["Connection-Id"] = connection_id
            headers["Provider-Config-Key"] = "google"
            
            response = requests.get(url, headers=headers, params=params, timeout=60)
            response.raise_for_status()
            data = response.json()
            
            documents = []
            events = data.get("items", [])
            
            for event in events:
                doc = self._event_to_document(event)
                if doc:
                    documents.append(doc)
            
            return documents
            
        except Exception as e:
            print(f"Error in Google Calendar fetch: {e}")
            raise
    
    def _event_to_document(self, event: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Convert Google Calendar event to canonical document - matches prototype logic"""
        try:
            event_id = event.get('id', '')
            summary = event.get('summary', 'Untitled Event')
            description = event.get('description', '')
            
            # Parse start/end - matches prototype
            start = event.get('start', {})
            end = event.get('end', {})
            
            # Build content - matches prototype
            content = description or summary
            
            # Build URL - matches prototype
            url = f"https://calendar.google.com/calendar/event?eid={event_id.replace('/', '%2F')}"
            
            # Parse timestamps
            start_datetime = None
            end_datetime = None
            now = datetime.utcnow()
            
            if start.get('dateTime'):
                try:
                    start_datetime = datetime.fromisoformat(start['dateTime'].replace('Z', '+00:00'))
                except:
                    start_datetime = now
            elif start.get('date'):
                try:
                    start_datetime = datetime.fromisoformat(start['date'])
                except:
                    start_datetime = now
            
            if end.get('dateTime'):
                try:
                    end_datetime = datetime.fromisoformat(end['dateTime'].replace('Z', '+00:00'))
                except:
                    end_datetime = now
            elif end.get('date'):
                try:
                    end_datetime = datetime.fromisoformat(end['date'])
                except:
                    end_datetime = now
            
            # Build metadata - matches prototype
            metadata = {
                "event_id": event_id,
                "summary": summary,
                "description": description,
                "start": start,
                "end": end,
                "location": event.get('location'),
                "attendees": [a.get('email') for a in event.get('attendees', [])],
                "status": event.get('status'),
                "doc_type": "calendar_event"
            }
            
            # Only include fields that come from API
            kwargs = {
                "remote_id": f"calendar:{event_id}",
                "parent_id": "google_calendar:primary",
                "doc_type": "calendar_event",
                "title": summary,
                "content_blob": content,
                "url": url,
                "metadata": metadata
            }
            
            # Add optional fields only if they exist
            if start_datetime:
                kwargs["created_at"] = start_datetime
            if end_datetime:
                kwargs["updated_at"] = end_datetime
            
            return self.to_canonical_schema(event, **kwargs)
        except Exception as e:
            print(f"Error converting event to document: {e}")
            return None

