"""
Embedding service - generates vector embeddings for text chunks
"""
import os
from typing import List, Optional
from dotenv import load_dotenv

load_dotenv()

# Default embedding model
DEFAULT_EMBEDDING_MODEL = "text-embedding-3-small"
DEFAULT_EMBEDDING_DIM = 1536  # Dimension for text-embedding-3-small


class EmbeddingService:
    """
    Service for generating text embeddings.
    
    Currently uses OpenAI embeddings API, but structured to allow
    easy swapping to other providers (local models, etc.)
    """
    
    def __init__(
        self,
        model: str = DEFAULT_EMBEDDING_MODEL,
        api_key: Optional[str] = None
    ):
        """
        Initialize embedding service.
        
        Args:
            model: Embedding model name (default: text-embedding-3-small)
            api_key: OpenAI API key (defaults to OPENAI_API_KEY env var)
        """
        self.model = model
        self.api_key = api_key or os.getenv("OPENAI_API_KEY")
        
        if not self.api_key:
            raise ValueError(
                "OPENAI_API_KEY environment variable must be set, "
                "or pass api_key parameter"
            )
        
        # Lazy import to avoid requiring openai package if not using embeddings
        self._openai = None
    
    def _get_openai_client(self):
        """Lazy load OpenAI client"""
        if self._openai is None:
            try:
                from openai import OpenAI
                self._openai = OpenAI(api_key=self.api_key)
            except ImportError:
                raise ImportError(
                    "openai package is required for embeddings. "
                    "Install with: pip install openai"
                )
        return self._openai
    
    def embed_text(self, text: str) -> List[float]:
        """
        Generate embedding for a single text.
        
        Args:
            text: Text to embed
            
        Returns:
            List of floats representing the embedding vector
        """
        if not text or len(text.strip()) == 0:
            # Return zero vector for empty text
            return [0.0] * DEFAULT_EMBEDDING_DIM
        
        client = self._get_openai_client()
        
        try:
            response = client.embeddings.create(
                model=self.model,
                input=text.strip()
            )
            return response.data[0].embedding
        except Exception as e:
            print(f"Error generating embedding: {e}")
            raise
    
    def embed_batch(self, texts: List[str], batch_size: int = 100) -> List[List[float]]:
        """
        Generate embeddings for multiple texts in batches.
        
        Args:
            texts: List of texts to embed
            batch_size: Number of texts to process per API call
            
        Returns:
            List of embedding vectors
        """
        if not texts:
            return []
        
        client = self._get_openai_client()
        all_embeddings = []
        
        # Process in batches
        for i in range(0, len(texts), batch_size):
            batch = texts[i:i + batch_size]
            
            # Filter out empty texts
            non_empty_batch = [(idx, text) for idx, text in enumerate(batch) if text and text.strip()]
            
            if not non_empty_batch:
                # All empty, add zero vectors
                all_embeddings.extend([[0.0] * DEFAULT_EMBEDDING_DIM] * len(batch))
                continue
            
            try:
                # Extract just the texts for API call
                batch_texts = [text for _, text in non_empty_batch]
                
                response = client.embeddings.create(
                    model=self.model,
                    input=batch_texts
                )
                
                # Map embeddings back to original batch positions
                batch_embeddings = {}
                for idx, (orig_idx, _) in enumerate(non_empty_batch):
                    batch_embeddings[orig_idx] = response.data[idx].embedding
                
                # Fill in embeddings (or zero vectors for empty texts)
                for j in range(len(batch)):
                    if j in batch_embeddings:
                        all_embeddings.append(batch_embeddings[j])
                    else:
                        all_embeddings.append([0.0] * DEFAULT_EMBEDDING_DIM)
                        
            except Exception as e:
                print(f"Error generating batch embeddings: {e}")
                # Fallback: generate embeddings one by one
                for text in batch:
                    try:
                        all_embeddings.append(self.embed_text(text))
                    except:
                        all_embeddings.append([0.0] * DEFAULT_EMBEDDING_DIM)
        
        return all_embeddings
    
    def get_embedding_dimension(self) -> int:
        """Get the dimension of embeddings produced by this model"""
        # text-embedding-3-small: 1536
        # text-embedding-3-large: 3072
        # text-embedding-ada-002: 1536
        if "large" in self.model.lower():
            return 3072
        return DEFAULT_EMBEDDING_DIM


# Global embedding service instance (lazy initialization)
_embedding_service: Optional[EmbeddingService] = None


def get_embedding_service() -> EmbeddingService:
    """Get or create global embedding service instance"""
    global _embedding_service
    if _embedding_service is None:
        _embedding_service = EmbeddingService()
    return _embedding_service

