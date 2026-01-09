"""
Gmail connector - matches prototype filtering and parsing
"""
from connectors.base import BaseConnector
from connectors.google.oauth import (
    get_google_oauth_url, 
    exchange_google_code, 
    refresh_google_token,
    get_google_service,
    GMAIL_SCOPES
)
from connectors.nango import get_nango_access_token, NANGO_BASE_URL, get_nango_headers
from typing import List, Dict, Any, Optional
from datetime import datetime
import base64
import email
import requests
from email.utils import parsedate_to_datetime


class GmailConnector(BaseConnector):
    """Gmail connector implementation"""
    
    def get_source_name(self) -> str:
        return "gmail"
    
    def get_oauth_url(self, redirect_uri: str, state: Optional[str] = None) -> str:
        connection_id = self.connector_id
        return get_google_oauth_url(GMAIL_SCOPES, redirect_uri, connection_id, state)
    
    def exchange_code_for_token(self, code: str, redirect_uri: str) -> Dict[str, Any]:
        connection_id = self.connector_id
        return exchange_google_code(code, connection_id)
    
    def refresh_token(self, refresh_token: str) -> Dict[str, Any]:
        connection_id = self.connector_id
        return refresh_google_token(connection_id)
    
    def fetch_documents(self, access_token: str, since: Optional[datetime] = None) -> List[Dict[str, Any]]:
        """Fetch Gmail messages as documents - matches prototype logic"""
        try:
            connection_id = self.connector_id
            base_url = f"{NANGO_BASE_URL}/proxy/gmail/v1/users/me"
            documents = []
            
            # List messages via Nango proxy
            headers = get_nango_headers()
            headers["Connection-Id"] = connection_id
            headers["Provider-Config-Key"] = "google"
            
            params = {"maxResults": 20}  # Match prototype default
            
            response = requests.get(
                f"{base_url}/messages",
                headers=headers,
                params=params,
                timeout=60
            )
            response.raise_for_status()
            msg_list = response.json()
            
            messages = msg_list.get("messages", [])
            
            for m in messages:
                msg_id = m.get("id")
                if not msg_id:
                    continue
                
                try:
                    # Get full message via Nango proxy
                    msg_response = requests.get(
                        f"{base_url}/messages/{msg_id}",
                        headers=headers,
                        params={"format": "full"},
                        timeout=60
                    )
                    msg_response.raise_for_status()
                    msg = msg_response.json()
                    
                    doc = self._message_to_document(msg)
                    if doc:
                        documents.append(doc)
                except Exception as e:
                    print(f"Error fetching message {msg_id}: {e}")
                    continue
            
            return documents
            
        except Exception as e:
            print(f"Error in Gmail fetch: {e}")
            raise
    
    def _message_to_document(self, message: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Convert Gmail message to canonical document - matches prototype logic"""
        try:
            msg_id = message.get('id', '')
            payload = message.get('payload', {})
            headers_list = payload.get('headers', [])
            
            # Convert headers list to dict - matches prototype
            headers = {
                h.get("name"): h.get("value")
                for h in headers_list
            }
            
            # Extract headers - matches prototype
            subject = headers.get("Subject", "No Subject")
            from_header = headers.get("From", "")
            to_header = headers.get("To", "")
            date_header = headers.get("Date", "")
            
            # Extract body - matches prototype logic
            body = ""
            def extract_parts(parts):
                nonlocal body
                for p in parts:
                    if p.get("mimeType") == "text/plain" and p.get("body", {}).get("data"):
                        body += base64.urlsafe_b64decode(
                            p["body"]["data"]
                        ).decode("utf-8", errors="ignore")
                    if p.get("parts"):
                        extract_parts(p["parts"])
            
            extract_parts(payload.get("parts", []))
            body_text = body or message.get('snippet', '')
            
            # Parse date - matches prototype
            message_date = datetime.utcnow()
            if date_header:
                try:
                    message_date = parsedate_to_datetime(date_header)
                except:
                    pass
            
            # Parse from email - matches prototype
            from_email = from_header
            from_name = from_header
            if "<" in from_header:
                from_name = from_header.split("<")[0].strip().strip('"')
                from_email = from_header.split("<")[-1].replace(">", "").strip()
            
            # Get thread ID
            thread_id = message.get('threadId', '')
            
            # Build content - matches prototype
            content_blob = body_text
            
            # Build metadata - matches prototype
            metadata = {
                "message_id": msg_id,
                "thread_id": thread_id,
                "from": from_header,
                "to": to_header,
                "subject": subject,
                "snippet": message.get('snippet', ''),
                "date": date_header,
                "doc_type": "email"
            }
            
            # Build URL
            url = f"https://mail.google.com/mail/u/0/#inbox/{msg_id}"
            
            # Only include fields that come from API
            kwargs = {
                "remote_id": f"gmail:{msg_id}",
                "parent_id": f"gmail:thread:{thread_id}",
                "doc_type": "email",
                "title": subject,
                "content_blob": content_blob[:50000],  # Limit content size
                "url": url,
                "metadata": metadata
            }
            
            # Add optional fields only if they exist
            if from_email:
                kwargs["author_id"] = from_email
                kwargs["author_email"] = from_email
            if from_name:
                kwargs["author_name"] = from_name
            if message_date:
                kwargs["created_at"] = message_date
                kwargs["updated_at"] = message_date
            
            return self.to_canonical_schema(message, **kwargs)
        except Exception as e:
            print(f"Error converting message to document: {e}")
            return None
    

