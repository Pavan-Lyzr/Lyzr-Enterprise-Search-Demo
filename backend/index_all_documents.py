"""
Script to index all documents that are not yet indexed
"""
import sys
from indexing.indexer import index_documents
from utils.db import get_database

def main():
    """Index all unindexed documents"""
    print("🔍 Checking for unindexed documents...\n")
    
    db = get_database()
    documents_collection = db["documents"]
    
    # Count unindexed documents
    total = documents_collection.count_documents({})
    indexed = documents_collection.count_documents({"is_indexed": True})
    not_indexed = documents_collection.count_documents({
        "is_fetched": True,
        "is_deleted": False,
        "is_indexed": {"$ne": True}
    })
    
    print(f"📊 Document status:")
    print(f"   Total documents: {total}")
    print(f"   Already indexed: {indexed}")
    print(f"   Not indexed: {not_indexed}\n")
    
    if not_indexed == 0:
        print("✅ All documents are already indexed!")
        return
    
    # Ask for confirmation if there are many documents
    if not_indexed > 1000:
        print(f"⚠️  Warning: {not_indexed} documents need to be indexed.")
        print("   This may take a while. Starting indexing...\n")
    
    # Index all unindexed documents
    print("🚀 Starting indexing process...\n")
    
    import time
    start_time = time.time()
    
    result = index_documents(
        limit=None,  # Index all
        chunk_size=1000,
        chunk_overlap=200,
        force_reindex=False  # Only index unindexed documents
    )
    
    elapsed_time = time.time() - start_time
    
    print("\n" + "="*60)
    print("📊 INDEXING RESULTS")
    print("="*60)
    print(f"✅ Documents processed: {result['documents_processed']}")
    print(f"✅ Documents indexed: {result['documents_indexed']}")
    print(f"✅ Total chunks created: {result['total_chunks_created']}")
    print(f"⏱️  Time taken: {elapsed_time:.1f} seconds ({elapsed_time/60:.1f} minutes)")
    
    # Show final status
    print("\n" + "="*60)
    print("📊 FINAL STATUS")
    print("="*60)
    final_indexed = documents_collection.count_documents({"is_indexed": True})
    final_not_indexed = documents_collection.count_documents({
        "is_fetched": True,
        "is_deleted": False,
        "is_indexed": {"$ne": True}
    })
    print(f"✅ Total indexed: {final_indexed}")
    print(f"⏳ Still not indexed: {final_not_indexed}")
    
    if result['errors']:
        print(f"\n❌ Errors: {len(result['errors'])}")
        print("   First 10 errors:")
        for error in result['errors'][:10]:
            print(f"   - {error}")
        if len(result['errors']) > 10:
            print(f"   ... and {len(result['errors']) - 10} more errors")
    
    print("\n✅ Indexing complete!")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Indexing interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

