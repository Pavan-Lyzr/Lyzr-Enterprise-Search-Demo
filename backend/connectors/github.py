"""
GitHub Connector for Lyzr Enterprise Search.
Adapted from enterprise-search-main to match current architecture.
"""
from connectors.base import BaseConnector
from connectors.nango import get_nango_access_token, get_nango_oauth_url, exchange_nango_code, refresh_nango_token, NANGO_BASE_URL
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import requests
import base64
import time
import os


GITHUB_API_BASE = "https://api.github.com"
# GitHub API rate limits: 5000 requests/hour = ~1.39 req/sec (OAuth App)
# We use conservative rate limiting
GITHUB_RATE_LIMIT_DELAY = 0.75  # ~1.33 req/sec to stay safe


class GitHubConnector(BaseConnector):
    """Connector for GitHub repositories, issues, PRs, and code"""
    
    def get_source_name(self) -> str:
        return "github"
    
    def get_oauth_url(self, redirect_uri: str, state: Optional[str] = None) -> str:
        """Generate GitHub OAuth URL via Nango"""
        connection_id = self.connector_id
        # GitHub OAuth scopes
        scopes = ["repo", "read:org", "read:user"]
        return get_nango_oauth_url(
            provider="github-app",
            connection_id=connection_id,
            redirect_uri=redirect_uri,
            scopes=scopes
        )
    
    def exchange_code_for_token(self, code: str, redirect_uri: str) -> Dict[str, Any]:
        """Exchange OAuth code for tokens via Nango"""
        connection_id = self.connector_id
        result = exchange_nango_code("github-app", code, connection_id)
        credentials = result.get("credentials", {})
        return {
            "access_token": credentials.get("access_token", ""),
            "refresh_token": credentials.get("refresh_token"),
            "expiry": credentials.get("expires_at"),
            "connection_id": connection_id
        }
    
    def refresh_token(self, refresh_token: str) -> Dict[str, Any]:
        """Refresh GitHub access token via Nango"""
        connection_id = self.connector_id
        result = refresh_nango_token("github-app", connection_id)
        credentials = result.get("credentials", {})
        return {
            "access_token": credentials.get("access_token", ""),
            "expiry": credentials.get("expires_at")
        }
    
    def _get_access_token(self, connection_id: str) -> str:
        """Get GitHub access token from Nango"""
        try:
            token = get_nango_access_token("github-app", connection_id)
            if not token:
                raise ValueError(f"No access token found for connection {connection_id}")
            print(f"Got GitHub token (length: {len(token) if token else 0})")
            return token
        except Exception as e:
            print(f"Error getting GitHub token from Nango: {e}")
            import traceback
            traceback.print_exc()
            raise
    
    def _github_request(self, method: str, endpoint: str, connection_id: str, params: Optional[dict] = None) -> tuple:
        """Make rate-limited GitHub API request"""
        token = self._get_access_token(connection_id)
        
        if not token:
            raise ValueError("No GitHub access token available")
        
        url = f"{GITHUB_API_BASE}/{endpoint.lstrip('/')}"
        headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github.v3+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }
        
        # Rate limiting
        time.sleep(GITHUB_RATE_LIMIT_DELAY)
        
        print(f"GitHub API request: {method} {endpoint}")
        response = requests.request(method, url, params=params, headers=headers, timeout=30)
        
        # Handle rate limit exceeded
        if response.status_code == 403 and "rate limit" in response.text.lower():
            reset_time = int(response.headers.get("X-RateLimit-Reset", 0))
            wait_time = max(reset_time - time.time(), 60)
            print(f"GitHub rate limit exceeded, waiting {wait_time}s")
            time.sleep(wait_time)
            response = requests.request(method, url, params=params, headers=headers, timeout=30)
        
        # Check for errors and log details
        if response.status_code >= 400:
            error_text = response.text
            print(f"GitHub API error ({response.status_code}): {error_text}")
            print(f"Request URL: {url}")
            print(f"Request params: {params}")
            print(f"Response headers: {dict(response.headers)}")
            
            # Try to parse error message
            try:
                error_json = response.json()
                if "message" in error_json:
                    print(f"GitHub error message: {error_json['message']}")
                if "documentation_url" in error_json:
                    print(f"Documentation: {error_json['documentation_url']}")
            except:
                pass
        
        response.raise_for_status()
        return response.json(), response.headers
    
    def _list_repositories(self, connection_id: str) -> List[dict]:
        """List all accessible repositories - supports both GitHub App and OAuth App"""
        repos = []
        page = 1
        per_page = 100
        
        # For GitHub Apps, Nango provides an installation access token
        # We should use /installation/repositories endpoint directly
        # This endpoint works with installation tokens from Nango
        print("Trying GitHub App installation endpoint: /installation/repositories")
        try:
            while True:
                data, headers = self._github_request(
                    "GET",
                    "/installation/repositories",
                    connection_id,
                    params={
                        "per_page": per_page,
                        "page": page
                    }
                )
                
                # GitHub App endpoint returns {"repositories": [...]}
                if isinstance(data, dict) and "repositories" in data:
                    repo_list = data["repositories"]
                elif isinstance(data, list):
                    repo_list = data
                else:
                    repo_list = []
                
                if not repo_list:
                    break
                
                repos.extend(repo_list)
                
                # Check for next page in Link header
                link_header = headers.get("Link", "")
                if 'rel="next"' not in link_header:
                    break
                
                page += 1
            
            print(f"✓ Successfully fetched {len(repos)} repositories using GitHub App installation endpoint")
            return repos
            
        except Exception as e:
            # If GitHub App endpoint fails, fall back to OAuth App endpoint
            error_msg = str(e)
            if "403" in error_msg or "404" in error_msg or "Resource not accessible" in error_msg:
                print(f"GitHub App endpoint failed ({error_msg[:100]}), trying OAuth App endpoint: /user/repos")
                repos = []
                page = 1
                
                while True:
                    try:
                        data, headers = self._github_request(
                            "GET",
                            "/user/repos",
                            connection_id,
                            params={
                                "per_page": per_page,
                                "page": page,
                                "sort": "updated",
                                "direction": "desc"
                            }
                        )
                        
                        if not data:
                            break
                        
                        repos.extend(data if isinstance(data, list) else [data])
                        
                        # Check for next page in Link header
                        link_header = headers.get("Link", "")
                        if 'rel="next"' not in link_header:
                            break
                        
                        page += 1
                    except Exception as oauth_error:
                        print(f"OAuth endpoint also failed: {oauth_error}")
                        raise
                
                print(f"✓ Successfully fetched {len(repos)} repositories using OAuth App endpoint")
                return repos
            else:
                # Re-raise if it's not a 403/404/permissions error
                print(f"Unexpected error: {error_msg}")
                raise
    
    def _fetch_repo_content(self, repo: dict, connection_id: str, since: Optional[datetime] = None) -> List[Dict[str, Any]]:
        """Fetch issues, PRs, and code files from a repository"""
        documents = []
        repo_full_name = repo["full_name"]
        repo_id = str(repo["id"])
        is_private = repo.get("private", False)
        
        # Configuration
        include_issues = self.config.get("include_issues", True)
        include_prs = self.config.get("include_prs", True)
        include_code = self.config.get("include_code", True)
        max_file_size_kb = self.config.get("max_file_size_kb", 100)
        code_extensions = self.config.get("code_extensions", [
            ".py", ".js", ".ts", ".java", ".go", ".rb", ".php", ".cpp", ".c", ".h",
            ".cs", ".swift", ".kt", ".rs", ".scala", ".sh", ".yml", ".yaml", ".json",
            ".md", ".txt", ".rst", ".sql"
        ])
        
        # Determine permissions
        permissions = {"allow": [f"org:{self.org_id}"], "deny": []}
        
        # Fetch repository README
        try:
            readme_data, _ = self._github_request(
                "GET",
                f"/repos/{repo_full_name}/readme",
                connection_id
            )
            
            readme_content = base64.b64decode(readme_data["content"]).decode("utf-8")
            
            doc = self._create_document(
                remote_id=f"github:repo:{repo_id}:readme",
                title=f"{repo_full_name} - README",
                content=readme_content,
                url=repo["html_url"],
                created_at=self._parse_timestamp(repo["created_at"]),
                updated_at=self._parse_timestamp(repo["updated_at"]),
                permissions=permissions,
                metadata={
                    "doc_type": "file",
                    "repo_name": repo_full_name,
                    "file_path": "README.md"
                }
            )
            if doc:
                documents.append(doc)
        except Exception as e:
            print(f"No README found for {repo_full_name}: {e}")
        
        # Fetch issues (if enabled)
        if include_issues:
            issues = self._fetch_issues(repo_full_name, connection_id, since, is_pr=False)
            documents.extend(issues)
        
        # Fetch pull requests (if enabled)
        if include_prs:
            prs = self._fetch_issues(repo_full_name, connection_id, since, is_pr=True)
            documents.extend(prs)
        
        # Fetch code files (if enabled) - simplified: only fetch README and issues/PRs for now
        # Full code file fetching can be added later if needed
        
        return documents
    
    def _fetch_issues(self, repo_full_name: str, connection_id: str, since: Optional[datetime] = None, is_pr: bool = False) -> List[Dict[str, Any]]:
        """Fetch issues or pull requests from a repository"""
        documents = []
        page = 1
        per_page = 100
        
        while True:
            params = {
                "state": "all",
                "per_page": per_page,
                "page": page,
                "sort": "updated",
                "direction": "desc"
            }
            
            if since:
                params["since"] = since.isoformat()
            
            try:
                data, headers = self._github_request(
                    "GET",
                    f"/repos/{repo_full_name}/issues",
                    connection_id,
                    params=params
                )
            except Exception as e:
                print(f"Error fetching issues from {repo_full_name}: {e}")
                break
            
            if not data:
                break
            
            for issue in data:
                # Filter: is_pr flag determines if we want PRs or issues
                has_pr_field = "pull_request" in issue
                if is_pr and not has_pr_field:
                    continue
                if not is_pr and has_pr_field:
                    continue
                
                # Build content
                content = f"# {issue['title']}\n\n{issue.get('body') or ''}"
                
                # Add labels
                if issue.get("labels"):
                    labels = [label["name"] for label in issue["labels"]]
                    content += f"\n\nLabels: {', '.join(labels)}"
                
                permissions = {"allow": [f"org:{self.org_id}"], "deny": []}
                
                doc = self._create_document(
                    remote_id=f"github:issue:{issue['id']}",
                    title=issue["title"],
                    content=content,
                    url=issue["html_url"],
                    created_at=self._parse_timestamp(issue["created_at"]),
                    updated_at=self._parse_timestamp(issue["updated_at"]),
                    author_id=issue["user"]["login"] if issue.get("user") else None,
                    author_name=issue["user"]["login"] if issue.get("user") else None,
                    permissions=permissions,
                    metadata={
                        "doc_type": "issue" if not is_pr else "pull_request",
                        "repo_name": repo_full_name,
                        "issue_number": issue["number"],
                        "state": issue["state"]
                    }
                )
                
                if doc:
                    documents.append(doc)
            
            # Check for next page
            link_header = headers.get("Link", "")
            if 'rel="next"' not in link_header:
                break
            
            page += 1
        
        return documents
    
    def _parse_timestamp(self, ts: str) -> datetime:
        """Parse ISO 8601 timestamp to datetime"""
        if not ts:
            return datetime.utcnow()
        try:
            return datetime.fromisoformat(ts.replace("Z", "+00:00"))
        except Exception:
            return datetime.utcnow()
    
    def _create_document(self, remote_id: str, title: str, content: str, url: str,
                        created_at: datetime, updated_at: datetime,
                        author_id: Optional[str] = None, author_name: Optional[str] = None,
                        permissions: Optional[Dict[str, List[str]]] = None,
                        metadata: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        """Create a document in canonical schema"""
        try:
            kwargs = {
                "remote_id": remote_id,
                "parent_id": "github:workspace",
                "doc_type": metadata.get("doc_type", "file") if metadata else "file",
                "title": title,
                "content_blob": content,
                "url": url,
                "created_at": created_at,
                "updated_at": updated_at,
                "permissions": permissions or {"allow": [f"org:{self.org_id}"], "deny": []},
                "metadata": metadata or {}
            }
            
            if author_id:
                kwargs["author_id"] = author_id
            if author_name:
                kwargs["author_name"] = author_name
            
            return self.to_canonical_schema({}, **kwargs)
        except Exception as e:
            print(f"Error creating document: {e}")
            return None
    
    def fetch_documents(self, access_token: str, since: Optional[datetime] = None) -> List[Dict[str, Any]]:
        """Fetch GitHub repositories, issues, PRs, and code files"""
        try:
            # access_token parameter is actually connection_id when using Nango
            connection_id = access_token if access_token else self.connector_id
            lookback_days = self.config.get("lookback_days", 365)
            
            # Determine time filter
            if since:
                time_filter = since
            else:
                time_filter = datetime.utcnow() - timedelta(days=lookback_days)
            
            all_documents = []
            
            # Fetch all repositories
            repos = self._list_repositories(connection_id)
            
            # Limit to first 10 repos for initial sync (can be configured)
            max_repos = self.config.get("max_repos", 10)
            repos = repos[:max_repos]
            
            for repo in repos:
                try:
                    repo_docs = self._fetch_repo_content(repo, connection_id, time_filter)
                    all_documents.extend(repo_docs)
                except Exception as e:
                    print(f"Error fetching content from {repo.get('full_name', 'unknown')}: {e}")
                    continue
            
            return all_documents
            
        except Exception as e:
            print(f"Error in GitHub fetch: {e}")
            raise

