"""
Script to analyze chunks, identify queryable topics, and clean up unnecessary documents
"""
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from utils.db import get_database
from collections import Counter
import re

def analyze_chunks():
    """Analyze chunks to see what topics/questions can be asked"""
    print("="*60)
    print("📊 ANALYZING CHUNKS FOR QUERYABLE TOPICS")
    print("="*60)
    
    db = get_database()
    chunks_collection = db["chunks"]
    documents_collection = db["documents"]
    
    # Get all chunks
    total_chunks = chunks_collection.count_documents({})
    print(f"\n📦 Total chunks: {total_chunks}")
    
    # Get chunks by source
    print("\n📊 Chunks by source:")
    pipeline = [
        {"$group": {"_id": "$source", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    source_counts = list(chunks_collection.aggregate(pipeline))
    for item in source_counts:
        source = item["_id"] or "unknown"
        count = item["count"]
        print(f"   {source}: {count:,}")
    
    # Sample chunks to identify topics
    print("\n🔍 Sampling chunks to identify topics...")
    sample_chunks = list(chunks_collection.find({}).limit(100))
    
    # Extract potential topics/keywords from chunk content
    topics = set()
    keywords = Counter()
    
    for chunk in sample_chunks:
        content = chunk.get("content", "").lower()
        title = chunk.get("title", "").lower()
        
        # Extract potential topics (capitalized words, product names, etc.)
        # Look for patterns like "Product Hunt", "Linear", etc.
        words = re.findall(r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b', chunk.get("content", ""))
        topics.update(words)
        
        # Count common keywords
        common_keywords = ['product', 'development', 'feature', 'bug', 'issue', 'ticket', 
                          'meeting', 'discussion', 'plan', 'strategy', 'roadmap', 'design',
                          'testing', 'deployment', 'architecture', 'api', 'integration']
        for keyword in common_keywords:
            if keyword in content or keyword in title:
                keywords[keyword] += 1
    
    print(f"\n💡 Potential topics found (from sample):")
    sorted_topics = sorted(topics)[:30]  # Show first 30
    for topic in sorted_topics:
        print(f"   - {topic}")
    
    print(f"\n🔑 Common keywords (from sample):")
    for keyword, count in keywords.most_common(15):
        print(f"   {keyword}: {count}")
    
    # Check what sources have chunks
    print(f"\n✅ Sources with indexed chunks (can be queried):")
    sources_with_chunks = [item["_id"] for item in source_counts if item["_id"]]
    for source in sources_with_chunks:
        print(f"   ✓ {source}")
    
    return source_counts

def analyze_documents():
    """Analyze documents to identify unnecessary ones"""
    print("\n" + "="*60)
    print("📄 ANALYZING DOCUMENTS")
    print("="*60)
    
    db = get_database()
    documents_collection = db["documents"]
    
    total_docs = documents_collection.count_documents({"is_deleted": False})
    print(f"\n📄 Total documents (not deleted): {total_docs:,}")
    
    # Documents by source
    print("\n📊 Documents by source:")
    pipeline = [
        {"$match": {"is_deleted": False}},
        {"$group": {"_id": "$source", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    doc_source_counts = list(documents_collection.aggregate(pipeline))
    for item in doc_source_counts:
        source = item["_id"] or "unknown"
        count = item["count"]
        print(f"   {source}: {count:,}")
    
    # Check indexing status
    print("\n📊 Indexing status:")
    indexed = documents_collection.count_documents({"is_indexed": True, "is_deleted": False})
    not_indexed = documents_collection.count_documents({"is_indexed": {"$ne": True}, "is_deleted": False})
    print(f"   Indexed: {indexed:,}")
    print(f"   Not indexed: {not_indexed:,}")
    
    # Check Linear documents specifically
    print("\n📊 Linear documents:")
    linear_total = documents_collection.count_documents({"source": "linear", "is_deleted": False})
    linear_indexed = documents_collection.count_documents({"source": "linear", "is_indexed": True, "is_deleted": False})
    linear_not_indexed = documents_collection.count_documents({"source": "linear", "is_indexed": {"$ne": True}, "is_deleted": False})
    print(f"   Total: {linear_total:,}")
    print(f"   Indexed: {linear_indexed:,}")
    print(f"   Not indexed: {linear_not_indexed:,}")
    
    # Identify documents that might be unnecessary
    # Look for documents with very short content or no content
    print("\n🔍 Identifying potentially unnecessary documents...")
    
    # Documents with no content or very short content
    short_content = list(documents_collection.find({
        "is_deleted": False,
        "$or": [
            {"content_blob": {"$exists": False}},
            {"content_blob": ""},
            {"content_blob": {"$regex": "^\\s*$"}}  # Only whitespace
        ]
    }).limit(10))
    
    print(f"\n   Documents with no/empty content: {len(short_content)} (showing first 10)")
    for doc in short_content[:5]:
        print(f"   - {doc.get('_id')}: {doc.get('source')} - {doc.get('title', 'No title')[:50]}")
    
    # Documents by doc_type to see what types exist
    print("\n📊 Documents by type:")
    pipeline = [
        {"$match": {"is_deleted": False}},
        {"$group": {"_id": "$doc_type", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    doc_type_counts = list(documents_collection.aggregate(pipeline))
    for item in doc_type_counts:
        doc_type = item["_id"] or "unknown"
        count = item["count"]
        print(f"   {doc_type}: {count:,}")
    
    return {
        "linear_not_indexed": linear_not_indexed,
        "short_content": len(short_content)
    }

def identify_unnecessary_documents():
    """Identify documents that can be safely removed"""
    print("\n" + "="*60)
    print("🗑️  IDENTIFYING UNNECESSARY DOCUMENTS")
    print("="*60)
    
    db = get_database()
    documents_collection = db["documents"]
    
    # Criteria for unnecessary documents:
    # 1. Empty or very short content
    # 2. Already deleted
    # 3. Duplicate entries (same remote_id, source, title)
    
    unnecessary = []
    
    # 1. Empty content documents
    empty_docs = list(documents_collection.find({
        "is_deleted": False,
        "$or": [
            {"content_blob": {"$exists": False}},
            {"content_blob": ""},
            {"content_blob": {"$regex": "^\\s*$"}}
        ]
    }))
    
    print(f"\n📄 Documents with empty/short content: {len(empty_docs)}")
    for doc in empty_docs[:10]:
        print(f"   - {doc.get('_id')}: {doc.get('source')} - {doc.get('title', 'No title')[:50]}")
        unnecessary.append(doc.get('_id'))
    
    # 2. Check for duplicates (same remote_id and source)
    print("\n🔍 Checking for duplicate documents...")
    pipeline = [
        {"$match": {"is_deleted": False, "remote_id": {"$exists": True}}},
        {"$group": {
            "_id": {"remote_id": "$remote_id", "source": "$source"},
            "count": {"$sum": 1},
            "docs": {"$push": "$$ROOT"}
        }},
        {"$match": {"count": {"$gt": 1}}},
        {"$limit": 20}
    ]
    duplicates = list(documents_collection.aggregate(pipeline))
    print(f"   Found {len(duplicates)} groups of duplicates (showing first 20)")
    
    duplicate_ids = []
    for dup in duplicates[:5]:
        docs = dup["docs"]
        print(f"   - {dup['_id']['source']} / {dup['_id']['remote_id']}: {len(docs)} duplicates")
        # Keep the first one, mark others for deletion
        for doc in docs[1:]:
            duplicate_ids.append(doc.get('_id'))
    
    unnecessary.extend(duplicate_ids)
    
    return unnecessary[:100]  # Limit to 100 for safety

def main():
    """Main analysis function"""
    print("\n" + "="*60)
    print("🔍 CHUNK ANALYSIS AND DOCUMENT CLEANUP ANALYSIS")
    print("="*60)
    
    # 1. Analyze chunks
    source_counts = analyze_chunks()
    
    # 2. Analyze documents
    doc_analysis = analyze_documents()
    
    # 3. Identify unnecessary documents
    unnecessary_ids = identify_unnecessary_documents()
    
    # Summary
    print("\n" + "="*60)
    print("📊 SUMMARY")
    print("="*60)
    print(f"\n✅ Sources with chunks (queryable):")
    sources_with_chunks = [item["_id"] for item in source_counts if item["_id"]]
    for source in sources_with_chunks:
        print(f"   - {source}")
    
    print(f"\n⚠️  Linear documents not indexed: {doc_analysis['linear_not_indexed']}")
    print(f"⚠️  Potentially unnecessary documents: {len(unnecessary_ids)}")
    
    print(f"\n💡 You can ask questions about topics from these sources:")
    print(f"   - Product Hunt (if chunks exist)")
    print(f"   - Linear (if indexed)")
    print(f"   - Slack, Gmail, GitHub, Notion, etc. (if chunks exist)")
    
    print(f"\n📝 Next steps:")
    print(f"   1. Review unnecessary documents list")
    print(f"   2. Index Linear documents if not indexed")
    print(f"   3. Remove unnecessary documents to free space")
    
    return {
        "sources_with_chunks": sources_with_chunks,
        "linear_not_indexed": doc_analysis['linear_not_indexed'],
        "unnecessary_count": len(unnecessary_ids),
        "unnecessary_ids": unnecessary_ids
    }

if __name__ == "__main__":
    try:
        result = main()
        print("\n✅ Analysis complete!")
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

