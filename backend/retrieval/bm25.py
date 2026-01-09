"""
BM25 keyword search implementation
Simple, deterministic BM25 for prototype use
"""
from typing import List, Dict, Any, Union
import re
from collections import Counter
import math


class BM25:
    """
    Simple BM25 implementation for keyword search.
    
    BM25 is a ranking function used to estimate the relevance of documents
    to a given search query. This is a basic implementation suitable for prototypes.
    
    Parameters:
        k1: Term frequency saturation parameter (default: 1.5)
        b: Length normalization parameter (default: 0.75)
    """
    
    def __init__(self, k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b
        self.documents: List[List[str]] = []
        self.doc_freqs: List[Dict[str, int]] = []
        self.idf: Dict[str, float] = {}
        self.avg_doc_len: float = 0.0
        self._fitted = False
    
    def _tokenize(self, text: str) -> List[str]:
        """Simple tokenization - split on whitespace and lowercase"""
        # Remove punctuation and split
        text = re.sub(r'[^\w\s]', ' ', text.lower())
        tokens = text.split()
        # Filter out very short tokens
        return [t for t in tokens if len(t) > 2]
    
    def fit(self, documents: List[str]):
        """
        Fit BM25 on a collection of documents.
        
        Args:
            documents: List of document texts
        """
        self.documents = [self._tokenize(doc) for doc in documents]
        self.doc_freqs = [Counter(doc) for doc in self.documents]
        
        # Calculate average document length
        doc_lens = [len(doc) for doc in self.documents]
        self.avg_doc_len = sum(doc_lens) / len(doc_lens) if doc_lens else 0.0
        
        # Calculate IDF (Inverse Document Frequency)
        doc_count = len(self.documents)
        term_doc_freq = Counter()
        
        for doc_freq in self.doc_freqs:
            for term in doc_freq.keys():
                term_doc_freq[term] += 1
        
        # IDF formula: log((N - df + 0.5) / (df + 0.5))
        # where N = total documents, df = documents containing term
        for term, df in term_doc_freq.items():
            self.idf[term] = math.log((doc_count - df + 0.5) / (df + 0.5))
        
        self._fitted = True
    
    def get_scores(self, query: str) -> List[float]:
        """
        Get BM25 scores for all documents given a query.
        
        Args:
            query: Search query string
            
        Returns:
            List of BM25 scores (one per document)
        """
        if not self._fitted:
            raise ValueError("BM25 must be fitted before scoring")
        
        query_terms = self._tokenize(query)
        scores = []
        
        for i, doc_freq in enumerate(self.doc_freqs):
            score = 0.0
            doc_len = len(self.documents[i])
            
            for term in query_terms:
                if term not in self.idf:
                    continue
                
                # Term frequency in this document
                tf = doc_freq.get(term, 0)
                
                if tf == 0:
                    continue
                
                # BM25 formula
                idf = self.idf[term]
                numerator = idf * tf * (self.k1 + 1)
                denominator = tf + self.k1 * (1 - self.b + self.b * (doc_len / self.avg_doc_len))
                
                score += numerator / denominator
            
            scores.append(score)
        
        return scores
    
    def get_top_n(self, query: str, n: int = 10) -> List[tuple]:
        """
        Get top N documents ranked by BM25 score.
        
        Args:
            query: Search query string
            n: Number of top results to return
            
        Returns:
            List of (index, score) tuples, sorted by score descending
        """
        scores = self.get_scores(query)
        # Get indices sorted by score
        indexed_scores = [(i, score) for i, score in enumerate(scores)]
        indexed_scores.sort(key=lambda x: x[1], reverse=True)
        return indexed_scores[:n]


def create_bm25_index(chunks: Union[List[Dict[str, Any]], List[str]]) -> BM25:
    """
    Create a BM25 index from a list of chunks or strings.
    
    Args:
        chunks: List of chunk dictionaries with "content" field, or list of strings
        
    Returns:
        Fitted BM25 instance
    """
    # Handle both dictionaries and strings
    if chunks and isinstance(chunks[0], dict):
        documents = [chunk.get("content", "") for chunk in chunks]
    else:
        documents = chunks  # Already strings
    bm25 = BM25()
    bm25.fit(documents)
    return bm25

