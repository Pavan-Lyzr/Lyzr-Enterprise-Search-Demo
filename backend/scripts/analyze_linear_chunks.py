"""
Script to analyze Linear chunks and suggest test queries
"""
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from utils.db import get_database
from collections import Counter
import re

def analyze_linear_chunks():
    """Analyze Linear chunks to suggest test queries"""
    print("="*60)
    print("📊 ANALYZING LINEAR CHUNKS FOR TEST QUERIES")
    print("="*60)
    
    db = get_database()
    chunks_collection = db["chunks"]
    documents_collection = db["documents"]
    
    # Get all Linear chunks
    linear_chunks = list(chunks_collection.find({"source": "linear"}))
    print(f"\n📦 Total Linear chunks: {len(linear_chunks)}")
    
    if len(linear_chunks) == 0:
        print("❌ No Linear chunks found! Make sure Linear documents are indexed.")
        return
    
    # Get Linear documents
    linear_docs = list(documents_collection.find({"source": "linear", "is_deleted": False}))
    print(f"📄 Total Linear documents: {len(linear_docs)}")
    
    # Analyze chunk content
    print("\n🔍 Analyzing chunk content...")
    
    # Extract keywords and topics
    all_keywords = Counter()
    titles = []
    content_samples = []
    
    for chunk in linear_chunks:
        content = chunk.get("content", "").lower()
        title = chunk.get("title", "")
        
        if title:
            titles.append(title)
        
        # Extract common keywords
        # Look for issue types, statuses, priorities, etc.
        keywords = [
            'bug', 'feature', 'task', 'story', 'epic', 'issue',
            'priority', 'urgent', 'high', 'medium', 'low',
            'blocked', 'in progress', 'done', 'todo', 'backlog',
            'sprint', 'milestone', 'release', 'version',
            'api', 'frontend', 'backend', 'database', 'ui', 'ux',
            'testing', 'qa', 'deploy', 'production', 'staging',
            'error', 'fix', 'update', 'refactor', 'optimize',
            'security', 'performance', 'scalability', 'migration'
        ]
        
        for keyword in keywords:
            if keyword in content:
                all_keywords[keyword] += 1
        
        # Sample content for analysis
        if len(content_samples) < 20:
            content_samples.append(content[:200])
    
    print(f"\n📊 Most common keywords in Linear chunks:")
    for keyword, count in all_keywords.most_common(20):
        print(f"   {keyword}: {count}")
    
    # Analyze titles
    print(f"\n📝 Sample Linear issue titles (first 30):")
    unique_titles = list(set(titles))[:30]
    for i, title in enumerate(unique_titles, 1):
        print(f"   {i}. {title}")
    
    # Extract specific topics from content
    print(f"\n💡 Suggested test queries based on content analysis:")
    
    # Group by common patterns
    test_queries = []
    
    # 1. Issue type queries
    if all_keywords.get('bug', 0) > 0:
        test_queries.append("bugs")
        test_queries.append("show me bugs")
        test_queries.append("what bugs are there")
    
    if all_keywords.get('feature', 0) > 0:
        test_queries.append("features")
        test_queries.append("new features")
        test_queries.append("feature requests")
    
    # 2. Priority queries
    if all_keywords.get('urgent', 0) > 0 or all_keywords.get('high', 0) > 0:
        test_queries.append("urgent issues")
        test_queries.append("high priority")
    
    # 3. Status queries
    if all_keywords.get('in progress', 0) > 0:
        test_queries.append("in progress issues")
        test_queries.append("what's being worked on")
    
    if all_keywords.get('blocked', 0) > 0:
        test_queries.append("blocked issues")
    
    # 4. Technical queries
    if all_keywords.get('api', 0) > 0:
        test_queries.append("API issues")
        test_queries.append("API related tickets")
    
    if all_keywords.get('frontend', 0) > 0:
        test_queries.append("frontend issues")
    
    if all_keywords.get('backend', 0) > 0:
        test_queries.append("backend issues")
    
    if all_keywords.get('database', 0) > 0:
        test_queries.append("database issues")
    
    # 5. Action queries
    if all_keywords.get('fix', 0) > 0:
        test_queries.append("fixes needed")
    
    if all_keywords.get('refactor', 0) > 0:
        test_queries.append("refactoring tasks")
    
    if all_keywords.get('optimize', 0) > 0:
        test_queries.append("optimization")
    
    # 6. Domain-specific queries (extract from titles)
    title_words = Counter()
    for title in titles:
        words = re.findall(r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b', title)
        for word in words:
            if len(word) > 3:  # Ignore short words
                title_words[word.lower()] += 1
    
    print(f"\n🎯 Recommended test queries:")
    for i, query in enumerate(test_queries[:15], 1):
        print(f"   {i}. \"{query}\"")
        print(f"      Try: {query} @linear")
    
    # Show specific issue titles that could be searched
    print(f"\n📋 Specific issue titles you can search for:")
    if unique_titles:
        for i, title in enumerate(unique_titles[:10], 1):
            # Extract a searchable phrase from title
            words = title.split()[:5]  # First 5 words
            search_phrase = ' '.join(words)
            print(f"   {i}. \"{search_phrase}\"")
    
    # Show content samples
    print(f"\n📄 Sample content snippets (to understand what's searchable):")
    for i, sample in enumerate(content_samples[:5], 1):
        print(f"\n   Sample {i}:")
        print(f"   {sample[:150]}...")
    
    # Summary
    print(f"\n" + "="*60)
    print("📊 SUMMARY")
    print("="*60)
    print(f"✅ Total Linear chunks: {len(linear_chunks)}")
    print(f"✅ Total Linear documents: {len(linear_docs)}")
    print(f"✅ Unique keywords found: {len(all_keywords)}")
    print(f"✅ Unique titles: {len(set(titles))}")
    
    print(f"\n💡 To test Linear search relevance:")
    print(f"   1. Use @linear to filter to Linear only")
    print(f"   2. Try queries based on keywords: {', '.join([k for k, v in all_keywords.most_common(5)])}")
    print(f"   3. Search for specific issue titles")
    print(f"   4. Test priority/status queries")
    print(f"   5. Test technical domain queries (API, frontend, backend, etc.)")

if __name__ == "__main__":
    try:
        analyze_linear_chunks()
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

