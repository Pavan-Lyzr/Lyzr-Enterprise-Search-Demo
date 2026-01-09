"""
Notion Connector for Lyzr Enterprise Search.
Adapted from enterprise-search-main to match current architecture.
"""
from connectors.base import BaseConnector
from connectors.nango import get_nango_access_token, get_nango_oauth_url, exchange_nango_code, refresh_nango_token, get_nango_headers, NANGO_BASE_URL
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import requests
import time


class NotionConnector(BaseConnector):
    """Notion connector that fetches pages, databases, and blocks"""
    
    def get_source_name(self) -> str:
        return "notion"
    
    def get_oauth_url(self, redirect_uri: str, state: Optional[str] = None) -> str:
        """Generate Notion OAuth URL via Nango"""
        connection_id = self.connector_id
        # Notion OAuth scopes
        scopes = ["read"]
        return get_nango_oauth_url(
            provider="notion",
            connection_id=connection_id,
            redirect_uri=redirect_uri,
            scopes=scopes
        )
    
    def exchange_code_for_token(self, code: str, redirect_uri: str) -> Dict[str, Any]:
        """Exchange OAuth code for tokens via Nango"""
        connection_id = self.connector_id
        result = exchange_nango_code("notion", code, connection_id)
        credentials = result.get("credentials", {})
        return {
            "access_token": credentials.get("access_token", ""),
            "refresh_token": credentials.get("refresh_token"),
            "expiry": credentials.get("expires_at"),
            "connection_id": connection_id
        }
    
    def refresh_token(self, refresh_token: str) -> Dict[str, Any]:
        """Refresh Notion access token via Nango"""
        connection_id = self.connector_id
        result = refresh_nango_token("notion", connection_id)
        credentials = result.get("credentials", {})
        return {
            "access_token": credentials.get("access_token", ""),
            "expiry": credentials.get("expires_at")
        }
    
    def _get_access_token(self, connection_id: str) -> str:
        """Get Notion access token from Nango"""
        try:
            return get_nango_access_token("notion", connection_id)
        except Exception as e:
            print(f"Error getting Notion token: {e}")
            raise
    
    def _notion_request(self, method: str, endpoint: str, connection_id: str, json: Optional[dict] = None, params: Optional[dict] = None) -> dict:
        """Make rate-limited Notion API request"""
        token = self._get_access_token(connection_id)
        
        url = f"https://api.notion.com/v1{endpoint}"
        headers = {
            "Authorization": f"Bearer {token}",
            "Notion-Version": "2022-06-28",
            "Content-Type": "application/json"
        }
        
        # Rate limiting: Notion allows 3 requests per second
        time.sleep(0.35)  # ~2.85 req/sec to stay safe
        
        print(f"Notion API request: {method} {endpoint}")
        response = requests.request(method, url, json=json, params=params, headers=headers, timeout=30)
        
        # Handle rate limit
        if response.status_code == 429:
            retry_after = int(response.headers.get("Retry-After", 60))
            print(f"Notion rate limit hit, waiting {retry_after}s")
            time.sleep(retry_after)
            response = requests.request(method, url, json=json, params=params, headers=headers, timeout=30)
        
        # Check for errors before raising
        if response.status_code >= 400:
            error_text = response.text
            print(f"Notion API error ({response.status_code}): {error_text}")
        
        response.raise_for_status()
        return response.json()
    
    def _search_pages(self, connection_id: str, start_cursor: Optional[str] = None) -> tuple:
        """Search for all pages and databases in workspace"""
        # Notion search API - try without filter first to get all objects
        # Then filter for pages in the results
        body = {
            "page_size": 100
        }
        
        if start_cursor:
            body["start_cursor"] = start_cursor
        
        try:
            data = self._notion_request("POST", "/search", connection_id, json=body)
            results = data.get("results", [])
            next_cursor = data.get("next_cursor")
            
            # Filter for pages only (object type == "page")
            pages = [r for r in results if r.get("object") == "page"]
            
            print(f"Notion search returned {len(results)} total objects, {len(pages)} pages")
            return pages, next_cursor
        except Exception as e:
            print(f"Error in Notion search: {e}")
            import traceback
            traceback.print_exc()
            raise
    
    def _get_page(self, page_id: str, connection_id: str) -> dict:
        """Get page details"""
        return self._notion_request("GET", f"/pages/{page_id}", connection_id)
    
    def _get_block_children(self, block_id: str, connection_id: str, start_cursor: Optional[str] = None) -> tuple:
        """Get children of a block"""
        params = {"page_size": 100}
        if start_cursor:
            params["start_cursor"] = start_cursor
        
        data = self._notion_request("GET", f"/blocks/{block_id}/children", connection_id, params=params)
        
        results = data.get("results", [])
        next_cursor = data.get("next_cursor")
        
        return results, next_cursor
    
    def _extract_text_from_rich_text(self, rich_text_array: List[dict]) -> str:
        """Extract plain text from Notion rich text array"""
        if not rich_text_array:
            return ""
        return "".join(rt.get("plain_text", "") for rt in rich_text_array)
    
    def _extract_text_from_block(self, block: dict) -> str:
        """Extract text content from a Notion block"""
        block_type = block.get("type")
        if not block_type:
            return ""
        
        content = block.get(block_type, {})
        
        # Text-based blocks
        if "rich_text" in content:
            return self._extract_text_from_rich_text(content["rich_text"])
        
        # Code blocks
        if block_type == "code" and "rich_text" in content:
            return self._extract_text_from_rich_text(content["rich_text"])
        
        # Callout blocks
        if block_type == "callout" and "rich_text" in content:
            return self._extract_text_from_rich_text(content["rich_text"])
        
        # Heading blocks
        if block_type in ["heading_1", "heading_2", "heading_3"] and "rich_text" in content:
            return self._extract_text_from_rich_text(content["rich_text"])
        
        # Quote blocks
        if block_type == "quote" and "rich_text" in content:
            return self._extract_text_from_rich_text(content["rich_text"])
        
        # To-do blocks
        if block_type == "to_do" and "rich_text" in content:
            text = self._extract_text_from_rich_text(content["rich_text"])
            checked = content.get("checked", False)
            return f"[{'x' if checked else ' '}] {text}"
        
        # Bulleted and numbered list items
        if block_type in ["bulleted_list_item", "numbered_list_item"] and "rich_text" in content:
            return self._extract_text_from_rich_text(content["rich_text"])
        
        return ""
    
    def _fetch_page_blocks(self, page_id: str, connection_id: str, depth: int = 0, max_depth: int = 5) -> List[dict]:
        """Recursively fetch all blocks for a page"""
        if depth >= max_depth:
            return []
        
        all_blocks = []
        cursor = None
        
        while True:
            blocks, next_cursor = self._get_block_children(page_id, connection_id, cursor)
            
            for block in blocks:
                all_blocks.append(block)
                
                # Recursively fetch children if block has_children
                if block.get("has_children", False):
                    children = self._fetch_page_blocks(block["id"], connection_id, depth + 1, max_depth)
                    all_blocks.extend(children)
            
            if not next_cursor:
                break
            cursor = next_cursor
        
        return all_blocks
    
    def _get_page_title(self, page: dict) -> str:
        """Extract page title from page properties"""
        properties = page.get("properties", {})
        
        # Try to find title property
        for prop_name, prop_value in properties.items():
            if prop_value.get("type") == "title":
                title_array = prop_value.get("title", [])
                return self._extract_text_from_rich_text(title_array)
        
        # Fallback to first property
        for prop_value in properties.values():
            if prop_value.get("type") == "title":
                return self._extract_text_from_rich_text(prop_value.get("title", []))
        
        return "Untitled"
    
    def _get_page_url(self, page_id: str) -> str:
        """Get Notion page URL"""
        clean_id = page_id.replace("-", "")
        return f"https://www.notion.so/{clean_id}"
    
    def _parse_timestamp(self, ts: str) -> datetime:
        """Parse ISO 8601 timestamp to datetime"""
        if not ts:
            return datetime.utcnow()
        try:
            return datetime.fromisoformat(ts.replace("Z", "+00:00"))
        except Exception:
            return datetime.utcnow()
    
    def fetch_documents(self, access_token: str, since: Optional[datetime] = None) -> List[Dict[str, Any]]:
        """Fetch Notion pages and their blocks as documents"""
        try:
            # access_token parameter is actually connection_id when using Nango
            connection_id = access_token if access_token else self.connector_id
            print(f"Starting Notion fetch for connection_id: {connection_id}")
            
            lookback_days = self.config.get("lookback_days", 365)
            include_blocks = self.config.get("include_blocks", True)
            max_block_depth = self.config.get("max_block_depth", 5)
            
            # Determine time filter
            if since:
                time_filter = since.isoformat() + "Z"
            else:
                time_filter = (datetime.utcnow() - timedelta(days=lookback_days)).isoformat() + "Z"
            
            print(f"Notion time filter: {time_filter}")
            all_documents = []
            
            # Search all pages
            cursor = None
            page_count = 0
            while True:
                print(f"Searching Notion pages (cursor: {cursor})...")
                pages, next_cursor = self._search_pages(connection_id, cursor)
                print(f"Found {len(pages)} pages in this batch")
                
                if not pages:
                    print("No pages found in this batch")
                    break
                
                for page in pages:
                    page_id = page["id"]
                    last_edited_time = page.get("last_edited_time", "")
                    
                    # Skip if not modified since last sync (incremental sync)
                    if since and last_edited_time and last_edited_time <= time_filter:
                        print(f"Skipping page {page_id} - not modified since last sync")
                        continue
                    
                    page_title = self._get_page_title(page)
                    print(f"Processing page: {page_title} ({page_id})")
                    created_time = page.get("created_time", "")
                    
                    # Build page content
                    page_content = f"# {page_title}\n\n"
                    
                    # Fetch blocks if enabled
                    if include_blocks:
                        try:
                            blocks = self._fetch_page_blocks(page_id, connection_id, max_depth=max_block_depth)
                            print(f"Fetched {len(blocks)} blocks for page {page_id}")
                            for block in blocks:
                                block_text = self._extract_text_from_block(block)
                                if block_text:
                                    page_content += block_text + "\n"
                        except Exception as e:
                            print(f"Error fetching blocks for page {page_id}: {e}")
                            # Continue without blocks
                    
                    # Create document
                    doc = self._page_to_document(
                        page,
                        page_content.strip(),
                        self._parse_timestamp(created_time),
                        self._parse_timestamp(last_edited_time)
                    )
                    
                    if doc:
                        all_documents.append(doc)
                        page_count += 1
                    else:
                        print(f"Failed to create document for page {page_id}")
                
                if not next_cursor:
                    print("No more pages to fetch")
                    break
                cursor = next_cursor
            
            print(f"Notion fetch complete: {page_count} pages processed, {len(all_documents)} documents created")
            return all_documents
            
        except Exception as e:
            print(f"Error in Notion fetch: {e}")
            import traceback
            traceback.print_exc()
            raise
    
    def _page_to_document(self, page: dict, content: str, created_at: datetime, updated_at: datetime) -> Optional[Dict[str, Any]]:
        """Convert Notion page to canonical document"""
        try:
            page_id = page["id"]
            page_title = self._get_page_title(page)
            
            kwargs = {
                "remote_id": f"notion:page:{page_id}",
                "parent_id": "notion:workspace",
                "doc_type": "page",
                "title": page_title,
                "content_blob": content,
                "url": self._get_page_url(page_id),
                "created_at": created_at,
                "updated_at": updated_at,
                "metadata": {
                    "doc_type": "page",
                    "title": page_title,
                    "notion_object": page.get("object"),
                    "workspace_id": page.get("parent", {}).get("workspace", True)
                }
            }
            
            return self.to_canonical_schema(page, **kwargs)
        except Exception as e:
            print(f"Error converting page to document: {e}")
            return None

