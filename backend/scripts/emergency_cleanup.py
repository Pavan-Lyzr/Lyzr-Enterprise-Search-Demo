"""
Emergency cleanup script - deletes chunks first to free space, then marks documents as deleted
"""
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from utils.db import get_database

def emergency_cleanup():
    """Delete chunks from empty documents to free space"""
    print("="*60)
    print("🚨 EMERGENCY CLEANUP - FREEING SPACE")
    print("="*60)
    
    db = get_database()
    documents_collection = db["documents"]
    chunks_collection = db["chunks"]
    
    # Find documents with empty content
    print("\n📄 Finding documents with empty/short content...")
    empty_query = {
        "is_deleted": False,
        "$or": [
            {"content_blob": {"$exists": False}},
            {"content_blob": ""},
            {"content_blob": {"$regex": "^\\s*$"}}  # Only whitespace
        ]
    }
    
    empty_docs = list(documents_collection.find(empty_query, {"_id": 1}))
    print(f"   Found {len(empty_docs)} documents with empty content")
    
    if not empty_docs:
        print("   No empty documents found!")
        return
    
    # Get document IDs
    doc_ids = [str(doc.get('_id')) for doc in empty_docs]
    
    # Delete chunks first (this frees space)
    print(f"\n🗑️  Deleting chunks from {len(doc_ids)} empty documents...")
    chunks_deleted = chunks_collection.delete_many({"document_id": {"$in": doc_ids}})
    print(f"   ✅ Deleted {chunks_deleted.deleted_count} chunks")
    
    # Now mark documents as deleted (this should work now that we freed space)
    print(f"\n📝 Marking {len(doc_ids)} documents as deleted...")
    try:
        # Do in batches to avoid issues
        batch_size = 100
        total_updated = 0
        for i in range(0, len(doc_ids), batch_size):
            batch = doc_ids[i:i+batch_size]
            result = documents_collection.update_many(
                {"_id": {"$in": [doc_id for doc_id in batch]}},
                {"$set": {"is_deleted": True}}
            )
            total_updated += result.modified_count
            print(f"   Batch {i//batch_size + 1}: Marked {result.modified_count} documents as deleted")
        
        print(f"\n✅ Successfully marked {total_updated} documents as deleted")
    except Exception as e:
        print(f"   ⚠️  Error marking documents as deleted: {e}")
        print(f"   But chunks were deleted, so space was freed!")
    
    # Check final status
    print("\n📊 Final status:")
    total_docs = documents_collection.count_documents({"is_deleted": False})
    total_chunks = chunks_collection.count_documents({})
    print(f"   Documents (not deleted): {total_docs:,}")
    print(f"   Total chunks: {total_chunks:,}")

if __name__ == "__main__":
    try:
        emergency_cleanup()
        print("\n✅ Emergency cleanup complete!")
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

