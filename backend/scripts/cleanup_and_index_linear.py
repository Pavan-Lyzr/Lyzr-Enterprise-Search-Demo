"""
Script to remove unnecessary documents and ensure Linear documents are chunked
"""
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from utils.db import get_database
from indexing.indexer import index_documents
from bson import ObjectId

def remove_unnecessary_documents(dry_run=True):
    """Remove unnecessary documents"""
    print("="*60)
    print("🗑️  REMOVING UNNECESSARY DOCUMENTS")
    print("="*60)
    
    db = get_database()
    documents_collection = db["documents"]
    chunks_collection = db["chunks"]
    
    # 1. Remove documents with empty content
    print("\n📄 Removing documents with empty/short content...")
    empty_query = {
        "is_deleted": False,
        "$or": [
            {"content_blob": {"$exists": False}},
            {"content_blob": ""},
            {"content_blob": {"$regex": "^\\s*$"}}  # Only whitespace
        ]
    }
    
    empty_docs = list(documents_collection.find(empty_query))
    print(f"   Found {len(empty_docs)} documents with empty content")
    
    if not dry_run and empty_docs:
        # Delete chunks first
        doc_ids = [str(doc.get('_id')) for doc in empty_docs]
        chunks_deleted = chunks_collection.delete_many({"document_id": {"$in": doc_ids}})
        print(f"   Deleted {chunks_deleted.deleted_count} chunks")
        
        # Mark documents as deleted
        result = documents_collection.update_many(
            empty_query,
            {"$set": {"is_deleted": True}}
        )
        print(f"   Marked {result.modified_count} documents as deleted")
    else:
        print(f"   [DRY RUN] Would remove {len(empty_docs)} documents")
    
    # 2. Remove duplicate documents (keep the first one)
    print("\n🔍 Removing duplicate documents...")
    pipeline = [
        {"$match": {"is_deleted": False, "remote_id": {"$exists": True}}},
        {"$group": {
            "_id": {"remote_id": "$remote_id", "source": "$source"},
            "count": {"$sum": 1},
            "docs": {"$push": {"_id": "$_id", "created_at": "$created_at"}}
        }},
        {"$match": {"count": {"$gt": 1}}}
    ]
    duplicates = list(documents_collection.aggregate(pipeline))
    
    duplicate_ids_to_remove = []
    for dup in duplicates:
        docs = sorted(dup["docs"], key=lambda x: x.get("created_at", ""))
        # Keep the first (oldest), remove the rest
        for doc in docs[1:]:
            duplicate_ids_to_remove.append(doc["_id"])
    
    print(f"   Found {len(duplicate_ids_to_remove)} duplicate documents to remove")
    
    if not dry_run and duplicate_ids_to_remove:
        # Delete chunks first
        doc_ids_str = [str(doc_id) for doc_id in duplicate_ids_to_remove]
        chunks_deleted = chunks_collection.delete_many({"document_id": {"$in": doc_ids_str}})
        print(f"   Deleted {chunks_deleted.deleted_count} chunks")
        
        # Mark documents as deleted
        result = documents_collection.update_many(
            {"_id": {"$in": duplicate_ids_to_remove}},
            {"$set": {"is_deleted": True}}
        )
        print(f"   Marked {result.modified_count} documents as deleted")
    else:
        print(f"   [DRY RUN] Would remove {len(duplicate_ids_to_remove)} duplicate documents")
    
    return len(empty_docs) + len(duplicate_ids_to_remove)

def index_linear_documents():
    """Index all Linear documents that are not indexed"""
    print("\n" + "="*60)
    print("📦 INDEXING LINEAR DOCUMENTS")
    print("="*60)
    
    db = get_database()
    documents_collection = db["documents"]
    
    # Count Linear documents
    linear_total = documents_collection.count_documents({"source": "linear", "is_deleted": False})
    linear_indexed = documents_collection.count_documents({"source": "linear", "is_indexed": True, "is_deleted": False})
    linear_not_indexed = documents_collection.count_documents({
        "source": "linear",
        "is_indexed": {"$ne": True},
        "is_deleted": False
    })
    
    print(f"\n📊 Linear documents status:")
    print(f"   Total: {linear_total:,}")
    print(f"   Already indexed: {linear_indexed:,}")
    print(f"   Not indexed: {linear_not_indexed:,}")
    
    if linear_not_indexed == 0:
        print("\n✅ All Linear documents are already indexed!")
        return
    
    print(f"\n🚀 Indexing {linear_not_indexed} Linear documents...")
    
    # Get all unindexed Linear documents
    linear_docs = list(documents_collection.find({
        "source": "linear",
        "is_indexed": {"$ne": True},
        "is_deleted": False
    }))
    
    print(f"   Found {len(linear_docs)} documents to index")
    
    # Index them using the indexer
    from indexing.indexer import index_document
    
    indexed_count = 0
    error_count = 0
    
    for i, doc in enumerate(linear_docs, 1):
        doc_id = str(doc.get('_id'))
        title = doc.get('title', 'Unknown')[:50]
        
        try:
            result = index_document(
                document_id=doc_id,
                chunk_size=1000,
                chunk_overlap=200,
                force_reindex=False
            )
            
            if result.get('status') == 'success':
                indexed_count += 1
                if i % 10 == 0:
                    print(f"   Progress: {i}/{len(linear_docs)} ({indexed_count} indexed, {error_count} errors)")
            else:
                error_count += 1
                print(f"   ⚠️  Error indexing {title}: {result.get('error', 'Unknown error')}")
        except Exception as e:
            error_count += 1
            print(f"   ❌ Exception indexing {title}: {str(e)}")
    
    print(f"\n✅ Indexing complete!")
    print(f"   Indexed: {indexed_count}")
    print(f"   Errors: {error_count}")
    
    # Verify final status
    final_indexed = documents_collection.count_documents({"source": "linear", "is_indexed": True, "is_deleted": False})
    print(f"\n📊 Final status: {final_indexed}/{linear_total} Linear documents indexed")

def main():
    """Main cleanup and indexing function"""
    print("\n" + "="*60)
    print("🧹 CLEANUP AND LINEAR INDEXING")
    print("="*60)
    
    import argparse
    parser = argparse.ArgumentParser(description='Cleanup documents and index Linear')
    parser.add_argument('--dry-run', action='store_true', help='Dry run (do not actually delete)')
    parser.add_argument('--skip-cleanup', action='store_true', help='Skip cleanup, only index Linear')
    parser.add_argument('--skip-index', action='store_true', help='Skip indexing, only cleanup')
    args = parser.parse_args()
    
    dry_run = args.dry_run
    
    if not args.skip_cleanup:
        removed = remove_unnecessary_documents(dry_run=dry_run)
        if dry_run:
            print(f"\n⚠️  DRY RUN: Would remove {removed} documents")
            print("   Run without --dry-run to actually remove documents")
        else:
            print(f"\n✅ Removed {removed} unnecessary documents")
    else:
        print("\n⏭️  Skipping cleanup (--skip-cleanup)")
    
    if not args.skip_index:
        index_linear_documents()
    else:
        print("\n⏭️  Skipping Linear indexing (--skip-index)")
    
    print("\n✅ All operations complete!")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Operation interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

