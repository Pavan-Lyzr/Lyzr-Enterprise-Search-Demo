"""
Debug script to check why a specific document isn't appearing in search results
"""
import sys
from utils.db import get_database
from retrieval.retriever import search
from retrieval.query_understanding import extract_search_terms

def debug_document_search(remote_id: str, query: str):
    """Debug why a document with a specific remote_id isn't appearing in search"""
    
    db = get_database()
    documents_collection = db["documents"]
    chunks_collection = db["chunks"]
    
    print(f"\n🔍 Debugging search for query: '{query}'")
    print(f"📄 Looking for document with remote_id: '{remote_id}'\n")
    
    # 1. Check if document exists
    document = documents_collection.find_one({"remote_id": remote_id})
    if not document:
        print(f"❌ Document with remote_id '{remote_id}' NOT FOUND in documents collection")
        return
    
    print(f"✅ Document found:")
    print(f"   _id: {document.get('_id')}")
    print(f"   title: {document.get('title', 'N/A')}")
    print(f"   source: {document.get('source')}")
    print(f"   is_indexed: {document.get('is_indexed', False)}")
    print(f"   content_blob length: {len(document.get('content_blob', ''))}")
    
    # Check if content contains the search term
    content = document.get('content_blob', '').lower()
    query_lower = query.lower()
    if query_lower in content:
        print(f"   ✅ Document content contains '{query}'")
        # Find the context around the match
        idx = content.find(query_lower)
        start = max(0, idx - 50)
        end = min(len(content), idx + len(query_lower) + 50)
        print(f"   Context: ...{content[start:end]}...")
    else:
        print(f"   ❌ Document content does NOT contain '{query}'")
    
    # 2. Check if chunks exist
    chunks = list(chunks_collection.find({"remote_id": remote_id}))
    print(f"\n📦 Chunks found: {len(chunks)}")
    
    if not chunks:
        print(f"❌ No chunks found for this document!")
        print(f"   Document is_indexed: {document.get('is_indexed', False)}")
        if not document.get('is_indexed', False):
            print(f"   ⚠️  Document is not indexed! Run indexing first.")
        return
    
    # 3. Check each chunk for the search term
    search_terms = extract_search_terms(query)
    print(f"\n🔎 Search terms extracted: {search_terms}")
    
    matching_chunks = []
    for i, chunk in enumerate(chunks):
        chunk_content = chunk.get('content', '').lower()
        chunk_id = chunk.get('_id')
        
        # Check if any search term is in the chunk
        has_term = any(term in chunk_content for term in search_terms)
        if has_term:
            matching_chunks.append((i, chunk))
            print(f"\n   ✅ Chunk {i} (id: {chunk_id[:20]}...) contains search term(s)")
            # Find the context
            for term in search_terms:
                if term in chunk_content:
                    idx = chunk_content.find(term)
                    start = max(0, idx - 50)
                    end = min(len(chunk_content), idx + len(term) + 50)
                    print(f"      Found '{term}': ...{chunk_content[start:end]}...")
    
    if not matching_chunks:
        print(f"\n❌ No chunks contain the search term(s)!")
        print(f"   This is why the document isn't appearing in search results.")
        return
    
    print(f"\n✅ Found {len(matching_chunks)} chunks containing search term(s)")
    
    # 4. Run actual search and see if it finds the document
    print(f"\n🔍 Running actual search for '{query}'...")
    results = search(query, top_k=50, use_cache=False)
    
    print(f"📊 Search returned {len(results)} results")
    
    # Check if any result matches our document
    found_in_results = False
    for i, result in enumerate(results):
        result_remote_id = result.get('remote_id', '')
        result_chunk_id = result.get('chunk_id', '')
        
        if remote_id in result_remote_id or any(chunk.get('_id') == result_chunk_id for _, chunk in matching_chunks):
            found_in_results = True
            print(f"\n✅ Document FOUND in search results at position {i+1}")
            print(f"   Score: {result.get('score', 'N/A')}")
            print(f"   Keyword score: {result.get('keyword_score', 'N/A')}")
            print(f"   Semantic score: {result.get('semantic_score', 'N/A')}")
            print(f"   Reranker score: {result.get('reranker_score', 'N/A')}")
            print(f"   Match type: {result.get('match_type', 'N/A')}")
            break
    
    if not found_in_results:
        print(f"\n❌ Document NOT FOUND in search results (even in top 50)")
        print(f"\n🔍 Possible reasons:")
        print(f"   1. Vector search didn't find it in top 200 candidates")
        print(f"   2. BM25 score was too low")
        print(f"   3. Combined score was too low after reranking")
        print(f"   4. Document might be filtered out by metadata filters")
        
        # Check the scores of matching chunks manually
        print(f"\n📊 Checking scores for matching chunks...")
        from retrieval.bm25 import create_bm25_index
        from retrieval.vector_search import vector_search_hybrid
        from indexing.embeddings import get_embedding_service
        
        # Get all candidate chunks from vector search
        embedding_service = get_embedding_service()
        query_embedding = embedding_service.embed_text(query)
        
        # Get semantic candidates (same as in search function)
        vector_results = vector_search_hybrid(
            query_embedding=query_embedding,
            filters={},  # No filters for debugging
            top_k=200,
            use_atlas=True
        )
        
        print(f"   Vector search returned {len(vector_results)} candidates")
        
        # Check if our chunks are in the vector results
        matching_chunk_ids = {str(chunk.get('_id')) for _, chunk in matching_chunks}
        vector_chunk_ids = {str(chunk.get('_id')) for chunk, _ in vector_results}
        
        found_in_vector = matching_chunk_ids.intersection(vector_chunk_ids)
        if found_in_vector:
            print(f"   ✅ {len(found_in_vector)} matching chunks found in vector search results")
            for chunk_id in found_in_vector:
                for chunk, score in vector_results:
                    if str(chunk.get('_id')) == chunk_id:
                        print(f"      Chunk {chunk_id[:20]}...: semantic_score={score:.4f}")
        else:
            print(f"   ❌ NO matching chunks found in vector search results!")
            print(f"   This is the problem - vector search isn't finding the document.")
            print(f"   The document might need better embeddings or the query needs to be more specific.")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python debug_search.py <remote_id> <query>")
        print("Example: python debug_search.py 'slack:C05BDEY79T4:1686214557.185819' 'mapping'")
        sys.exit(1)
    
    remote_id = sys.argv[1]
    query = sys.argv[2]
    
    debug_document_search(remote_id, query)

