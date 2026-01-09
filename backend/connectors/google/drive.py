"""
Google Drive connector - matches prototype filtering and parsing
"""
from connectors.base import BaseConnector
from connectors.google.oauth import (
    get_google_oauth_url, 
    exchange_google_code, 
    refresh_google_token,
    get_google_service,
    GOOGLE_DRIVE_SCOPES
)
from connectors.parsers import (
    parse_pdf_bytes,
    parse_docx_bytes,
    is_readable_text,
    MAX_FILE_SIZE_BYTES
)
from connectors.nango import get_nango_access_token, NANGO_BASE_URL
from typing import List, Dict, Any, Optional
from datetime import datetime
import requests
import base64

EXPORT_MIME_MAP = {
    "application/vnd.google-apps.document": "text/plain",
    "application/vnd.google-apps.spreadsheet": "text/csv",
    "application/vnd.google-apps.presentation": "text/plain"
}


def nango_get_raw(url: str, connection_id: str, params: Optional[Dict[str, Any]] = None) -> bytes:
    """Get raw file content via Nango proxy"""
    from connectors.nango import get_nango_headers
    
    headers = get_nango_headers()
    headers["Connection-Id"] = connection_id
    headers["Provider-Config-Key"] = "google"
    
    response = requests.get(url, headers=headers, params=params, timeout=120)
    response.raise_for_status()
    return response.content


def fetch_drive_file_content(file: Dict[str, Any], connection_id: str) -> Optional[str]:
    """Fetch and parse file content. Returns readable text or None - matches prototype logic"""
    file_id = file.get("id", "")
    mime = file.get("mimeType", "")
    filename = file.get("name", "")
    size = int(file.get("size", 0) or 0)

    if size and size > MAX_FILE_SIZE_BYTES:
        print(f"  ⏭️  Skipping large file: {filename} ({size} bytes)")
        return None

    try:
        # Google-native docs → export as text
        if mime in EXPORT_MIME_MAP:
            raw = nango_get_raw(
                f"{NANGO_BASE_URL}/proxy/drive/v3/files/{file_id}/export",
                connection_id,
                params={"mimeType": EXPORT_MIME_MAP[mime]}
            )
            text = raw.decode("utf-8", errors="ignore")
            if is_readable_text(text):
                return text
            return None

        # Binary files → download and parse
        raw = nango_get_raw(
            f"{NANGO_BASE_URL}/proxy/drive/v3/files/{file_id}",
            connection_id,
            params={"alt": "media"}
        )

        # PDF files - parse immediately
        if mime == "application/pdf" or filename.lower().endswith('.pdf'):
            return parse_pdf_bytes(raw)

        # DOCX files - parse immediately
        elif mime == "application/vnd.openxmlformats-officedocument.wordprocessingml.document" or filename.lower().endswith('.docx'):
            return parse_docx_bytes(raw)

        # Text files - decode directly
        elif mime and (mime.startswith('text/') or mime == 'application/json'):
            text = raw.decode("utf-8", errors="ignore")
            if is_readable_text(text):
                return text
            return None

        # Other files - try to decode as text, but verify readability
        else:
            try:
                text = raw.decode("utf-8", errors="ignore")
                if is_readable_text(text):
                    return text
                return None
            except:
                return None

    except Exception as e:
        print(f"  ❌ Error processing {filename}: {e}")
        return None


class GoogleDriveConnector(BaseConnector):
    """Google Drive connector implementation"""
    
    def get_source_name(self) -> str:
        return "google-drive"
    
    def get_oauth_url(self, redirect_uri: str, state: Optional[str] = None) -> str:
        connection_id = self.connector_id
        return get_google_oauth_url(GOOGLE_DRIVE_SCOPES, redirect_uri, connection_id, state)
    
    def exchange_code_for_token(self, code: str, redirect_uri: str) -> Dict[str, Any]:
        connection_id = self.connector_id
        return exchange_google_code(code, connection_id)
    
    def refresh_token(self, refresh_token: str) -> Dict[str, Any]:
        connection_id = self.connector_id
        return refresh_google_token(connection_id)
    
    def fetch_documents(self, access_token: str, since: Optional[datetime] = None) -> List[Dict[str, Any]]:
        """Fetch Google Drive files as documents - matches prototype logic"""
        try:
            # access_token parameter is actually connection_id when using Nango
            connection_id = access_token if access_token else self.connector_id
            print(f"Google Drive fetch: using connection_id {connection_id}")
            
            # Use Nango proxy instead of direct Google API
            url = f"{NANGO_BASE_URL}/proxy/drive/v3/files"
            
            params = {
                "pageSize": 50,
                "orderBy": "modifiedTime desc",
                "fields": "files(id,name,mimeType,size,createdTime,modifiedTime,webViewLink,owners)"
            }
            
            if since:
                time_str = since.strftime('%Y-%m-%dT%H:%M:%S.000Z')
                params["q"] = f"trashed=false and modifiedTime > '{time_str}'"
            else:
                params["q"] = "trashed=false"
            
            documents = []
            page_token = None
            file_count = 0
            
            print(f"Fetching Google Drive files (since: {since})...")
            
            while True:
                try:
                    if page_token:
                        params["pageToken"] = page_token
                    
                    # Get files via Nango proxy
                    from connectors.nango import get_nango_headers
                    headers = get_nango_headers()
                    headers["Connection-Id"] = connection_id
                    headers["Provider-Config-Key"] = "google"
                    
                    print(f"  Requesting Drive files (page token: {page_token[:20] if page_token else 'none'}...)")
                    response = requests.get(url, headers=headers, params=params, timeout=60)
                    
                    # Check for errors
                    if response.status_code >= 400:
                        error_text = response.text
                        print(f"  Google Drive API error ({response.status_code}): {error_text}")
                        try:
                            error_json = response.json()
                            if "error" in error_json:
                                print(f"  Error details: {error_json['error']}")
                        except:
                            pass
                    
                    response.raise_for_status()
                    data = response.json()
                    
                    files = data.get('files', [])
                    print(f"  Found {len(files)} files in this batch")
                    
                    for file in files:
                        # Skip folders - matches prototype
                        if file.get("mimeType") == "application/vnd.google-apps.folder":
                            continue
                        
                        file_count += 1
                        doc = self._file_to_document(file, connection_id)
                        if doc:
                            documents.append(doc)
                            if file_count % 10 == 0:
                                print(f"  Processed {file_count} files, {len(documents)} documents created")
                    
                    page_token = data.get('nextPageToken')
                    if not page_token:
                        print(f"  No more pages, total files processed: {file_count}")
                        break
                        
                except Exception as e:
                    print(f"Error fetching Drive files: {e}")
                    import traceback
                    traceback.print_exc()
                    break
            
            print(f"✓ Google Drive fetch complete: {len(documents)} documents from {file_count} files")
            return documents
            
        except Exception as e:
            print(f"Error in Google Drive fetch: {e}")
            raise
    
    def _file_to_document(self, file: Dict[str, Any], connection_id: str) -> Optional[Dict[str, Any]]:
        """Convert Google Drive file to canonical document - matches prototype logic"""
        try:
            file_id = file.get('id', '')
            file_name = file.get('name', 'Untitled')
            mime_type = file.get('mimeType', '')
            web_link = file.get('webViewLink', f"https://drive.google.com/file/d/{file_id}/view")
            
            # Parse timestamps
            created_time = None
            modified_time = None
            if file.get('createdTime'):
                created_time = datetime.fromisoformat(file['createdTime'].replace('Z', '+00:00'))
            if file.get('modifiedTime'):
                modified_time = datetime.fromisoformat(file['modifiedTime'].replace('Z', '+00:00'))
            
            # Get owner
            owners = file.get('owners', [])
            owner_email = None
            owner_name = None
            if owners:
                owner = owners[0]
                owner_email = owner.get('emailAddress') or owner.get('displayName')
                owner_name = owner.get('displayName') or owner_email
            
            # Fetch and parse file content - matches prototype logic
            content = fetch_drive_file_content(file, connection_id)
            content_blob = content if content else (file.get('description', '') or '')
            
            # Only create document if we have readable content or it's a Google Doc
            if not content and not mime_type.startswith('application/vnd.google-apps.'):
                # Skip files without readable content (binary files)
                return None
            
            # Build metadata - matches prototype
            metadata = {
                "file_id": file_id,
                "name": file_name,
                "mime_type": mime_type,
                "size": file.get('size'),
                "created_time": file.get('createdTime'),
                "modified_time": file.get('modifiedTime'),
                "web_view_link": web_link,
                "owners": [o.get('emailAddress') or o.get('displayName') for o in owners],
                "content_parsed": content is not None and len(content) > 0,
                "doc_type": "file"
            }
            
            # Only include fields that come from API
            kwargs = {
                "remote_id": f"drive:{file_id}",
                "parent_id": "google_drive:root",
                "doc_type": "file",
                "title": file_name,
                "content_blob": content_blob[:50000] if content_blob else '',  # Limit content size
                "url": web_link,
                "metadata": metadata
            }
            
            # Add optional fields only if they exist
            if owner_email:
                kwargs["author_id"] = owner_email
                kwargs["author_email"] = owner_email
            if owner_name:
                kwargs["author_name"] = owner_name
            if created_time:
                kwargs["created_at"] = created_time
            if modified_time:
                kwargs["updated_at"] = modified_time
            
            return self.to_canonical_schema(file, **kwargs)
        except Exception as e:
            print(f"Error converting file to document: {e}")
            return None

