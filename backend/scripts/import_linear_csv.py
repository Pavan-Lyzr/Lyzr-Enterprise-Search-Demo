"""
Import Linear tickets from CSV files into the documents collection
"""
import csv
import sys
import os
from typing import List, Dict, Any, Optional
from datetime import datetime

# Add parent directory to path so we can import utils
script_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.dirname(script_dir)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from utils.db import get_database
from bson import ObjectId
import uuid


DOCUMENTS_COLLECTION = "documents"
DEFAULT_ORG_ID = "69559ecc727bfa2037c1d9ec"  # Default org_id - update if needed
DEFAULT_CONNECTOR_ID = "linear-connector"  # Update if you have a specific connector ID
DEFAULT_EMBEDDING_MODEL = "text-embedding-3-small"  # Default embedding model


def parse_date(date_value: Any) -> datetime:
    """
    Parse date from various formats.
    Handles ISO strings, timestamps, and None values.
    """
    if date_value is None or date_value == "":
        return datetime.utcnow()
    
    if isinstance(date_value, datetime):
        return date_value
    
    if isinstance(date_value, str):
        # Try ISO format first
        try:
            return datetime.fromisoformat(date_value.replace('Z', '+00:00'))
        except:
            pass
        
        # Try common date formats
        formats = [
            "%Y-%m-%d %H:%M:%S",
            "%Y-%m-%dT%H:%M:%S",
            "%Y-%m-%dT%H:%M:%S.%f",
            "%Y-%m-%d",
            "%m/%d/%Y",
            "%d/%m/%Y",
        ]
        
        for fmt in formats:
            try:
                return datetime.strptime(date_value, fmt)
            except:
                continue
    
    # If all else fails, return current time
    return datetime.utcnow()


def map_csv_row_to_document(row: Dict[str, Any], org_id: str, connector_id: str) -> Dict[str, Any]:
    """
    Map a CSV row to the document schema.
    
    Common Linear CSV columns:
    - id, identifier, number, title, description, status, priority, assignee, 
      creator, team, project, labels, created_at, updated_at, url, etc.
    """
    # Extract common fields (case-insensitive)
    row_lower = {k.lower(): v for k, v in row.items()}
    
    # Get remote_id (prefer 'id', then 'identifier', then 'number', then generate)
    remote_id = (
        row_lower.get('id') or 
        row_lower.get('identifier') or 
        row_lower.get('number') or 
        f"linear-{uuid.uuid4().hex[:12]}"
    )
    
    # Get title
    title = (
        row_lower.get('title') or 
        row_lower.get('name') or 
        f"Linear Ticket {remote_id}"
    )
    
    # Build content_blob from description and other fields
    content_parts = []
    
    if row_lower.get('description'):
        content_parts.append(f"Description: {row_lower['description']}")
    
    if row_lower.get('status'):
        content_parts.append(f"Status: {row_lower['status']}")
    
    if row_lower.get('priority'):
        content_parts.append(f"Priority: {row_lower['priority']}")
    
    if row_lower.get('assignee'):
        content_parts.append(f"Assignee: {row_lower['assignee']}")
    
    if row_lower.get('team'):
        content_parts.append(f"Team: {row_lower['team']}")
    
    if row_lower.get('project'):
        content_parts.append(f"Project: {row_lower['project']}")
    
    if row_lower.get('labels'):
        content_parts.append(f"Labels: {row_lower['labels']}")
    
    # Add all other fields as metadata
    metadata = {}
    for key, value in row.items():
        if key.lower() not in ['id', 'identifier', 'number', 'title', 'name', 'description']:
            if value and str(value).strip():
                metadata[key.lower()] = str(value).strip()
    
    content_blob = "\n\n".join(content_parts) if content_parts else title
    
    # Get dates
    created_at = parse_date(row_lower.get('created_at') or row_lower.get('created'))
    updated_at = parse_date(row_lower.get('updated_at') or row_lower.get('updated') or row_lower.get('modified'))
    
    # Get author info
    author_name = (
        row_lower.get('creator') or 
        row_lower.get('author') or 
        row_lower.get('created_by') or 
        "Unknown"
    )
    author_id = author_name.lower().replace(" ", "-")
    author_email = row_lower.get('creator_email') or row_lower.get('author_email')
    
    # Get URL
    url = row_lower.get('url') or row_lower.get('link') or ""
    
    # Build document
    document = {
        "schema_version": "1.0.0",
        "connector_id": connector_id,
        "org_id": org_id,
        "source": "linear",
        "remote_id": str(remote_id),
        "parent_id": row_lower.get('project') or row_lower.get('team') or "",
        "doc_type": "issue" if row_lower.get('type') != 'epic' else "epic",
        "title": str(title),
        "content_blob": content_blob,
        "url": str(url) if url else "",
        "author_id": author_id,
        "author_email": author_email if author_email else None,
        "author_name": str(author_name),
        "created_at": created_at,
        "updated_at": updated_at,
        "indexed_at": datetime.utcnow(),
        "permissions": {
            "allow": [f"org:{org_id}"],
            "deny": []
        },
        "embedding_model": DEFAULT_EMBEDDING_MODEL,
        "embedding_updated_at": datetime.utcnow(),
        "is_deleted": False,
        "is_fetched": True,
        "is_indexed": False,  # Will be indexed later
        "metadata": metadata
    }
    
    return document


def import_csv_file(
    csv_file_path: str,
    org_id: str = DEFAULT_ORG_ID,
    connector_id: str = DEFAULT_CONNECTOR_ID,
    batch_size: int = 100
) -> Dict[str, Any]:
    """
    Import a CSV file of Linear tickets into the documents collection.
    
    Args:
        csv_file_path: Path to the CSV file
        org_id: Organization ID
        connector_id: Connector ID
        batch_size: Number of documents to insert in each batch
        
    Returns:
        Dictionary with import results
    """
    db = get_database()
    documents_collection = db[DOCUMENTS_COLLECTION]
    
    if not os.path.exists(csv_file_path):
        return {
            "status": "error",
            "error": f"File not found: {csv_file_path}",
            "documents_imported": 0
        }
    
    print(f"\n📄 Processing CSV file: {csv_file_path}")
    
    documents_to_insert = []
    documents_imported = 0
    documents_skipped = 0
    errors = []
    
    try:
        with open(csv_file_path, 'r', encoding='utf-8') as f:
            # Try to detect delimiter
            sample = f.read(1024)
            f.seek(0)
            sniffer = csv.Sniffer()
            delimiter = sniffer.sniff(sample).delimiter
            
            reader = csv.DictReader(f, delimiter=delimiter)
            total_rows = sum(1 for _ in reader)
            f.seek(0)
            reader = csv.DictReader(f, delimiter=delimiter)
            
            print(f"   Found {total_rows} rows in CSV")
            
            for row_num, row in enumerate(reader, 1):
                try:
                    # Skip empty rows
                    if not any(row.values()):
                        documents_skipped += 1
                        continue
                    
                    # Map to document schema
                    document = map_csv_row_to_document(row, org_id, connector_id)
                    
                    # Check if document already exists
                    existing = documents_collection.find_one({
                        "org_id": org_id,
                        "source": "linear",
                        "remote_id": document["remote_id"]
                    })
                    
                    if existing:
                        documents_skipped += 1
                        if row_num % 100 == 0:
                            print(f"   ⏭️  Row {row_num}/{total_rows}: Skipped (already exists)")
                        continue
                    
                    documents_to_insert.append(document)
                    
                    # Insert in batches
                    if len(documents_to_insert) >= batch_size:
                        try:
                            documents_collection.insert_many(documents_to_insert)
                            documents_imported += len(documents_to_insert)
                            print(f"   ✅ Rows {row_num - len(documents_to_insert) + 1}-{row_num}/{total_rows}: "
                                  f"Inserted {len(documents_to_insert)} documents "
                                  f"(Total: {documents_imported} imported, {documents_skipped} skipped)")
                            documents_to_insert = []
                        except Exception as e:
                            errors.append(f"Row {row_num}: Batch insert error: {e}")
                            documents_to_insert = []
                    
                    # Log progress for every 10 rows
                    elif row_num % 10 == 0:
                        print(f"   📊 Row {row_num}/{total_rows}: "
                              f"Prepared {len(documents_to_insert)} documents "
                              f"(Total: {documents_imported} imported, {documents_skipped} skipped)")
                
                except Exception as e:
                    errors.append(f"Row {row_num}: {e}")
                    documents_skipped += 1
                    if row_num % 100 == 0:
                        print(f"   ⚠️  Row {row_num}/{total_rows}: Error - {e}")
            
            # Insert remaining documents
            if documents_to_insert:
                try:
                    documents_collection.insert_many(documents_to_insert)
                    documents_imported += len(documents_to_insert)
                    print(f"   ✅ Final batch: Inserted {len(documents_to_insert)} documents")
                except Exception as e:
                    errors.append(f"Final batch insert error: {e}")
        
        return {
            "status": "success",
            "file": csv_file_path,
            "documents_imported": documents_imported,
            "documents_skipped": documents_skipped,
            "errors": errors
        }
    
    except Exception as e:
        return {
            "status": "error",
            "file": csv_file_path,
            "error": str(e),
            "documents_imported": documents_imported,
            "documents_skipped": documents_skipped,
            "errors": errors
        }


def main():
    """Import multiple CSV files"""
    if len(sys.argv) < 2:
        print("Usage: python import_linear_csv.py <csv_file1> [csv_file2] [csv_file3] [csv_file4]")
        print("\nExample:")
        print("  python import_linear_csv.py tickets1.csv tickets2.csv tickets3.csv tickets4.csv")
        sys.exit(1)
    
    csv_files = sys.argv[1:]
    
    print("="*60)
    print("📥 LINEAR CSV IMPORT")
    print("="*60)
    print(f"📁 Files to import: {len(csv_files)}")
    for i, f in enumerate(csv_files, 1):
        print(f"   {i}. {f}")
    print()
    
    results = []
    total_imported = 0
    total_skipped = 0
    all_errors = []
    
    for csv_file in csv_files:
        result = import_csv_file(csv_file)
        results.append(result)
        
        if result["status"] == "success":
            total_imported += result["documents_imported"]
            total_skipped += result["documents_skipped"]
            if result["errors"]:
                all_errors.extend(result["errors"])
        else:
            all_errors.append(f"{csv_file}: {result.get('error', 'Unknown error')}")
    
    # Final summary
    print("\n" + "="*60)
    print("📊 IMPORT SUMMARY")
    print("="*60)
    print(f"✅ Total documents imported: {total_imported}")
    print(f"⏭️  Total documents skipped: {total_skipped}")
    print(f"❌ Total errors: {len(all_errors)}")
    
    if all_errors:
        print(f"\n⚠️  Errors ({len(all_errors)}):")
        for error in all_errors[:20]:  # Show first 20 errors
            print(f"   - {error}")
        if len(all_errors) > 20:
            print(f"   ... and {len(all_errors) - 20} more errors")
    
    print("\n✅ Import complete!")
    print(f"\n💡 Next step: Run indexing to make documents searchable:")
    print(f"   python index_all_documents.py")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Import interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

