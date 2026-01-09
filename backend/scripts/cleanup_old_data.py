"""
Script to delete old data (older than 1.5 years) but keep Product Hunt related data
"""
import sys
import os
from datetime import datetime, timedelta
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from utils.db import get_database

def cleanup_old_data(dry_run=True):
    """Delete data older than 1.5 years, but keep Product Hunt related data"""
    print("="*60)
    print("🧹 CLEANUP OLD DATA (Keep Product Hunt + Last 1.5 Years)")
    print("="*60)
    
    db = get_database()
    documents_collection = db["documents"]
    chunks_collection = db["chunks"]
    
    # Calculate cutoff date (1.5 years ago)
    cutoff_date = datetime.utcnow() - timedelta(days=365 * 1.5)
    print(f"\n📅 Cutoff date: {cutoff_date.strftime('%Y-%m-%d %H:%M:%S')} UTC")
    print(f"   Keeping: All data from {cutoff_date.strftime('%Y-%m-%d')} onwards")
    print(f"   Keeping: All Product Hunt related data (regardless of age)")
    print(f"   Deleting: Everything else older than {cutoff_date.strftime('%Y-%m-%d')}")
    
    # Find documents older than cutoff
    print("\n📄 Analyzing documents...")
    
    # Get all documents that are older than cutoff
    old_docs_query = {
        "is_deleted": False,
        "created_at": {"$lt": cutoff_date}
    }
    
    old_docs = list(documents_collection.find(old_docs_query, {
        "_id": 1,
        "title": 1,
        "content_blob": 1,
        "source": 1,
        "created_at": 1
    }))
    
    print(f"   Found {len(old_docs)} documents older than cutoff date")
    
    # Identify Product Hunt related documents (keep these)
    product_hunt_keywords = ["product hunt", "producthunt", "ph", "#producthunt"]
    product_hunt_doc_ids = []
    docs_to_delete = []
    
    print("\n🔍 Identifying Product Hunt related documents...")
    for doc in old_docs:
        title = (doc.get("title", "") or "").lower()
        content = (doc.get("content_blob", "") or "").lower()
        
        # Check if document is related to Product Hunt
        is_product_hunt = any(keyword in title or keyword in content for keyword in product_hunt_keywords)
        
        if is_product_hunt:
            product_hunt_doc_ids.append(str(doc.get("_id")))
        else:
            docs_to_delete.append(str(doc.get("_id")))
    
    print(f"   ✅ Found {len(product_hunt_doc_ids)} Product Hunt related documents (keeping)")
    print(f"   🗑️  Found {len(docs_to_delete)} documents to delete")
    
    if not dry_run and docs_to_delete:
        print(f"\n🗑️  Deleting chunks from {len(docs_to_delete)} old documents...")
        
        # Delete chunks first (this frees space)
        chunks_deleted = chunks_collection.delete_many({"document_id": {"$in": docs_to_delete}})
        print(f"   ✅ Deleted {chunks_deleted.deleted_count} chunks")
        
        # Mark documents as deleted
        print(f"\n📝 Marking {len(docs_to_delete)} documents as deleted...")
        try:
            batch_size = 100
            total_updated = 0
            for i in range(0, len(docs_to_delete), batch_size):
                batch = docs_to_delete[i:i+batch_size]
                result = documents_collection.update_many(
                    {"_id": {"$in": batch}},
                    {"$set": {"is_deleted": True}}
                )
                total_updated += result.modified_count
                if (i // batch_size + 1) % 10 == 0:
                    print(f"   Progress: {i + len(batch)}/{len(docs_to_delete)} documents processed")
            
            print(f"\n✅ Successfully marked {total_updated} documents as deleted")
        except Exception as e:
            print(f"   ⚠️  Error marking documents as deleted: {e}")
            print(f"   But chunks were deleted, so space was freed!")
    else:
        print(f"\n[DRY RUN] Would delete:")
        print(f"   - {len(docs_to_delete)} documents")
        print(f"   - Chunks associated with those documents")
        print(f"\n   Would keep:")
        print(f"   - {len(product_hunt_doc_ids)} Product Hunt documents")
        print(f"   - All documents from last 1.5 years")
    
    # Also check for orphaned chunks (chunks without documents or from deleted documents)
    print("\n🔍 Checking for orphaned chunks...")
    try:
        # Get all document IDs that are not deleted
        active_doc_ids = set()
        for doc in documents_collection.find({"is_deleted": False}, {"_id": 1}):
            active_doc_ids.add(str(doc.get("_id")))
        
        # Find chunks that reference deleted or non-existent documents
        all_chunks = chunks_collection.find({}, {"document_id": 1, "_id": 1})
        orphaned_chunk_ids = []
        
        for chunk in all_chunks:
            doc_id = chunk.get("document_id")
            if doc_id and doc_id not in active_doc_ids:
                orphaned_chunk_ids.append(chunk.get("_id"))
        
        if orphaned_chunk_ids:
            print(f"   Found {len(orphaned_chunk_ids)} orphaned chunks")
            if not dry_run:
                orphaned_deleted = chunks_collection.delete_many({"_id": {"$in": orphaned_chunk_ids}})
                print(f"   ✅ Deleted {orphaned_deleted.deleted_count} orphaned chunks")
            else:
                print(f"   [DRY RUN] Would delete {len(orphaned_chunk_ids)} orphaned chunks")
        else:
            print("   ✅ No orphaned chunks found")
    except Exception as e:
        print(f"   ⚠️  Error checking orphaned chunks: {e}")
    
    # Final status
    print("\n📊 Final status:")
    total_docs = documents_collection.count_documents({"is_deleted": False})
    total_chunks = chunks_collection.count_documents({})
    product_hunt_docs = documents_collection.count_documents({
        "is_deleted": False,
        "$or": [
            {"title": {"$regex": "product.hunt|producthunt", "$options": "i"}},
            {"content_blob": {"$regex": "product.hunt|producthunt", "$options": "i"}}
        ]
    })
    
    print(f"   Documents (not deleted): {total_docs:,}")
    print(f"   Total chunks: {total_chunks:,}")
    print(f"   Product Hunt documents: {product_hunt_docs:,}")
    
    # Check database size
    try:
        db_stats = db.command("dbStats")
        total_size_mb = (db_stats.get('dataSize', 0) + db_stats.get('indexSize', 0)) / (1024 * 1024)
        print(f"   Database size: {total_size_mb:.2f} MB")
        
        if total_size_mb < 400:
            print(f"\n✅ Database has space available! ({total_size_mb:.2f} MB / 512 MB)")
            print(f"   You can now index Linear documents!")
        else:
            print(f"\n⚠️  Database still near capacity ({total_size_mb:.2f} MB / 512 MB)")
    except Exception as e:
        print(f"   ⚠️  Could not check database size: {e}")

def main():
    """Main cleanup function"""
    import argparse
    parser = argparse.ArgumentParser(description='Cleanup old data, keep Product Hunt')
    parser.add_argument('--execute', action='store_true', help='Actually delete (default is dry run)')
    args = parser.parse_args()
    
    dry_run = not args.execute
    
    if dry_run:
        print("\n⚠️  DRY RUN MODE - No data will be deleted")
        print("   Run with --execute to actually delete data\n")
    else:
        print("\n⚠️  EXECUTION MODE - Data will be permanently deleted!")
        response = input("   Are you sure you want to continue? (yes/no): ")
        if response.lower() != 'yes':
            print("   Cancelled.")
            return
    
    cleanup_old_data(dry_run=dry_run)
    
    if dry_run:
        print("\n💡 To actually perform the cleanup, run:")
        print("   python3 scripts/cleanup_old_data.py --execute")
    else:
        print("\n✅ Cleanup complete!")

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

