"""
Script to check MongoDB database size and identify what's taking up space
"""
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from utils.db import get_database

def check_database_size():
    """Check database and collection sizes"""
    print("="*60)
    print("📊 DATABASE SIZE ANALYSIS")
    print("="*60)
    
    db = get_database()
    
    # Get database stats
    print("\n📦 Database Statistics:")
    try:
        db_stats = db.command("dbStats")
        print(f"   Database: {db_stats.get('db', 'unknown')}")
        print(f"   Data Size: {db_stats.get('dataSize', 0) / (1024 * 1024):.2f} MB")
        print(f"   Storage Size: {db_stats.get('storageSize', 0) / (1024 * 1024):.2f} MB")
        print(f"   Index Size: {db_stats.get('indexSize', 0) / (1024 * 1024):.2f} MB")
        print(f"   Total Size: {(db_stats.get('dataSize', 0) + db_stats.get('indexSize', 0)) / (1024 * 1024):.2f} MB")
    except Exception as e:
        print(f"   ⚠️  Could not get database stats: {e}")
    
    # Get collection stats
    print("\n📊 Collection Statistics:")
    collections = ['documents', 'chunks', 'connectors']
    
    total_data_size = 0
    total_storage_size = 0
    total_index_size = 0
    
    for collection_name in collections:
        try:
            collection = db[collection_name]
            stats = db.command("collStats", collection_name)
            
            data_size_mb = stats.get('size', 0) / (1024 * 1024)
            storage_size_mb = stats.get('storageSize', 0) / (1024 * 1024)
            index_size_mb = stats.get('totalIndexSize', 0) / (1024 * 1024)
            count = stats.get('count', 0)
            
            total_data_size += data_size_mb
            total_storage_size += storage_size_mb
            total_index_size += index_size_mb
            
            print(f"\n   {collection_name}:")
            print(f"      Documents: {count:,}")
            print(f"      Data Size: {data_size_mb:.2f} MB")
            print(f"      Storage Size: {storage_size_mb:.2f} MB")
            print(f"      Index Size: {index_size_mb:.2f} MB")
            print(f"      Total: {data_size_mb + index_size_mb:.2f} MB")
        except Exception as e:
            print(f"   ⚠️  Could not get stats for {collection_name}: {e}")
    
    print(f"\n📊 Total Across All Collections:")
    print(f"   Total Data Size: {total_data_size:.2f} MB")
    print(f"   Total Storage Size: {total_storage_size:.2f} MB")
    print(f"   Total Index Size: {total_index_size:.2f} MB")
    print(f"   Grand Total: {total_data_size + total_index_size:.2f} MB")
    
    # Check chunks collection in detail
    print("\n📦 Chunks Collection Details:")
    chunks_collection = db["chunks"]
    
    # Count chunks by source
    pipeline = [
        {"$group": {
            "_id": "$source",
            "count": {"$sum": 1},
            "avg_size": {"$avg": {"$bsonSize": "$$ROOT"}}
        }},
        {"$sort": {"count": -1}}
    ]
    
    try:
        chunk_stats = list(chunks_collection.aggregate(pipeline))
        for stat in chunk_stats:
            source = stat["_id"] or "unknown"
            count = stat["count"]
            avg_size = stat.get("avg_size", 0)
            estimated_total_mb = (count * avg_size) / (1024 * 1024)
            print(f"   {source}: {count:,} chunks, ~{estimated_total_mb:.2f} MB")
    except Exception as e:
        print(f"   ⚠️  Could not analyze chunks by source: {e}")
    
    # Check documents collection
    print("\n📄 Documents Collection Details:")
    documents_collection = db["documents"]
    
    # Count documents by source
    pipeline = [
        {"$match": {"is_deleted": False}},
        {"$group": {
            "_id": "$source",
            "count": {"$sum": 1}
        }},
        {"$sort": {"count": -1}}
    ]
    
    try:
        doc_stats = list(documents_collection.aggregate(pipeline))
        for stat in doc_stats:
            source = stat["_id"] or "unknown"
            count = stat["count"]
            print(f"   {source}: {count:,} documents")
    except Exception as e:
        print(f"   ⚠️  Could not analyze documents by source: {e}")
    
    # Recommendations
    print("\n💡 Recommendations:")
    if total_data_size + total_index_size >= 500:
        print("   ⚠️  Database is near or at capacity!")
        print("   1. Upgrade MongoDB Atlas plan for more storage")
        print("   2. Delete old/unused chunks")
        print("   3. Archive old documents")
        print("   4. Remove empty documents (1,549 found)")
    else:
        print("   ✅ Database has space available")
        print("   You can proceed with indexing Linear documents")

if __name__ == "__main__":
    try:
        check_database_size()
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

