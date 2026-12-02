"""
Embedding service for text vectorization using various models
"""
import logging
from typing import Any, Dict, List, Optional, Union
from sentence_transformers import SentenceTransformer
import openai
from app.config import settings

logger = logging.getLogger(__name__)


class EmbeddingService:
    """
    Service for generating text embeddings using various embedding models.

    Supports project-level embedding model selection with lazy-loaded model cache.
    """

    # Known local embedding models and dimensions. Unknown local sentence-transformer
    # models are loaded on demand and their dimension is detected at runtime.
    KNOWN_EMBEDDING_MODELS: Dict[str, Dict[str, Any]] = {
        "sentence-transformers/all-MiniLM-L6-v2": {"dimension": 384, "provider": "local"},
        "sentence-transformers/all-mpnet-base-v2": {"dimension": 768, "provider": "local"},
        "sentence-transformers/multi-qa-MiniLM-L6-cos-v1": {"dimension": 384, "provider": "local"},
        "text-embedding-ada-002": {"dimension": 1536, "provider": "openai"},
        "text-embedding-3-small": {"dimension": 1536, "provider": "openai"},
        "text-embedding-3-large": {"dimension": 3072, "provider": "openai"},
    }

    _model_cache: Dict[str, SentenceTransformer] = {}

    def __init__(self, model_name: Optional[str] = None):
        self.model_name = model_name or settings.embedding_model
        self.dimension = self.KNOWN_EMBEDDING_MODELS.get(self.model_name, {}).get(
            "dimension", settings.embedding_dimension
        )
        self._local_model = None

        # Configure OpenAI if API key is available
        if settings.openai_api_key:
            openai.api_key = settings.openai_api_key

        # Lazily load default model only when used to avoid expensive startup in all contexts.

    @classmethod
    def get_model_info(cls, model_name: str) -> Dict[str, Any]:
        """Return metadata for a model; unknown local models default to local provider."""
        if model_name in cls.KNOWN_EMBEDDING_MODELS:
            return {"name": model_name, **cls.KNOWN_EMBEDDING_MODELS[model_name]}
        if model_name.startswith("text-embedding-"):
            return {"name": model_name, "provider": "openai", "dimension": None}
        return {"name": model_name, "provider": "local", "dimension": None}

    @classmethod
    def is_openai_model(cls, model_name: str) -> bool:
        return cls.get_model_info(model_name).get("provider") == "openai"

    def _load_local_model(self, model_name: Optional[str] = None) -> SentenceTransformer:
        """Load or fetch a cached local SentenceTransformer model."""
        resolved_name = model_name or self.model_name
        if resolved_name in self._model_cache:
            self._local_model = self._model_cache[resolved_name]
            return self._local_model

        try:
            model = SentenceTransformer(resolved_name)
            self._model_cache[resolved_name] = model
            self._local_model = model
            # Update known dimension cache for runtime-loaded local models.
            dim = model.get_sentence_embedding_dimension()
            if dim:
                info = self.KNOWN_EMBEDDING_MODELS.get(resolved_name, {"provider": "local"})
                info["dimension"] = dim
                info["provider"] = "local"
                self.KNOWN_EMBEDDING_MODELS[resolved_name] = info
                if resolved_name == self.model_name:
                    self.dimension = dim
            logger.info(f"Loaded local embedding model: {resolved_name}")
            return model
        except Exception as e:
            logger.error(f"Failed to load local embedding model {resolved_name}: {e}")
            raise

    async def embed_text(
        self,
        text: Union[str, List[str]],
        model_provider: str = "local",
        model_name: Optional[str] = None,
    ) -> Union[List[float], List[List[float]]]:
        """
        Generate embeddings for text using specified provider/model.

        Args:
            text: Single text string or list of texts
            model_provider: Provider to use ("local", "openai")
            model_name: Optional embedding model name. When provided, it takes precedence.

        Returns:
            Embedding vector(s)
        """
        if isinstance(text, str):
            texts = [text]
            single_text = True
        else:
            texts = list(text)
            single_text = False

        resolved_model = model_name or self.model_name
        resolved_provider = model_provider
        if model_name:
            resolved_provider = self.get_model_info(resolved_model).get("provider", model_provider)

        try:
            if resolved_provider == "openai" and settings.openai_api_key:
                embeddings = await self._embed_with_openai(texts, model_name=resolved_model)
            elif resolved_provider == "openai":
                logger.warning(
                    "OpenAI embedding model %s requested but no OPENAI_API_KEY configured; falling back to local default model %s",
                    resolved_model,
                    settings.embedding_model,
                )
                embeddings = await self._embed_with_local_model(texts, model_name=settings.embedding_model)
                resolved_model = settings.embedding_model
            else:
                embeddings = await self._embed_with_local_model(texts, model_name=resolved_model)

            if single_text:
                return embeddings[0] if embeddings else []
            return embeddings

        except Exception as e:
            logger.error(f"Embedding generation failed for model {resolved_model}: {e}")
            return [] if single_text else [[] for _ in texts]

    async def _embed_with_local_model(self, texts: List[str], model_name: Optional[str] = None) -> List[List[float]]:
        """Generate embeddings using local SentenceTransformer model."""
        model = self._load_local_model(model_name=model_name)
        embeddings = model.encode(
            texts,
            convert_to_tensor=False,
            normalize_embeddings=True
        )
        return embeddings.tolist()

    async def _embed_with_openai(self, texts: List[str], model_name: Optional[str] = None) -> List[List[float]]:
        """Generate embeddings using OpenAI API."""
        resolved_model = model_name or "text-embedding-ada-002"
        try:
            response = await openai.Embedding.acreate(
                input=texts,
                model=resolved_model,
            )
            return [item["embedding"] for item in response["data"]]
        except Exception as e:
            logger.error(f"OpenAI embedding failed for {resolved_model}: {e}")
            # Fallback to local default model
            return await self._embed_with_local_model(texts, model_name=settings.embedding_model)

    def get_embedding_dimension(self, model_provider: str = "local", model_name: Optional[str] = None) -> int:
        """Get embedding dimension for the specified provider/model."""
        resolved_model = model_name or self.model_name
        info = self.get_model_info(resolved_model)
        if info.get("dimension"):
            return int(info["dimension"])
        if (model_provider == "openai" or info.get("provider") == "openai") and not model_name:
            return 1536
        if info.get("provider") == "local":
            model = self._load_local_model(resolved_model)
            dim = model.get_sentence_embedding_dimension()
            return int(dim or self.dimension)
        return self.dimension
    
    def chunk_text_for_embedding(
        self, 
        text: str, 
        max_chunk_size: int = 512,
        overlap_size: int = 50
    ) -> List[Dict[str, Any]]:
        """
        Split text into chunks suitable for embedding
        
        Args:
            text: Input text to chunk
            max_chunk_size: Maximum characters per chunk
            overlap_size: Overlap between chunks
        
        Returns:
            List of chunk dictionaries with text and metadata
        """
        if len(text) <= max_chunk_size:
            return [{
                "text": text,
                "chunk_index": 0,
                "start_char": 0,
                "end_char": len(text),
                "chunk_size": len(text)
            }]
        
        chunks = []
        start = 0
        chunk_index = 0
        
        while start < len(text):
            end = min(start + max_chunk_size, len(text))
            
            # Try to break at word boundary
            if end < len(text):
                # Look for last space within reasonable distance
                for i in range(end, max(start + max_chunk_size - 100, start), -1):
                    if text[i] == ' ':
                        end = i
                        break
            
            chunk_text = text[start:end].strip()
            
            if chunk_text:  # Only add non-empty chunks
                chunks.append({
                    "text": chunk_text,
                    "chunk_index": chunk_index,
                    "start_char": start,
                    "end_char": end,
                    "chunk_size": len(chunk_text)
                })
                chunk_index += 1
            
            # Move start position with overlap
            start = max(start + max_chunk_size - overlap_size, end)
            
            # Prevent infinite loop
            if start >= len(text):
                break
        
        return chunks
    
    async def embed_document_chunks(
        self,
        chunks: List[Dict[str, Any]],
        model_provider: str = "local",
        model_name: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """
        Generate embeddings for document chunks.

        Args:
            chunks: List of chunk dictionaries
            model_provider: Provider to use for embeddings
            model_name: Optional model name override

        Returns:
            Chunks with added embedding vectors
        """
        if not chunks:
            return []

        resolved_model = model_name or self.model_name
        texts = [chunk["text"] for chunk in chunks]
        embeddings = await self.embed_text(texts, model_provider=model_provider, model_name=resolved_model)

        for i, chunk in enumerate(chunks):
            embedding = embeddings[i] if i < len(embeddings) else []
            chunk["embedding"] = embedding
            chunk["embedding_model"] = resolved_model
            chunk["embedding_dimension"] = len(embedding) if embedding else self.get_embedding_dimension(
                model_provider=model_provider, model_name=resolved_model
            )

        return chunks
    
    def calculate_similarity(
        self, 
        embedding1: List[float], 
        embedding2: List[float]
    ) -> float:
        """
        Calculate cosine similarity between two embeddings
        """
        import numpy as np
        
        # Convert to numpy arrays
        vec1 = np.array(embedding1)
        vec2 = np.array(embedding2)
        
        # Calculate cosine similarity
        dot_product = np.dot(vec1, vec2)
        norm1 = np.linalg.norm(vec1)
        norm2 = np.linalg.norm(vec2)
        
        if norm1 == 0 or norm2 == 0:
            return 0.0
        
        similarity = dot_product / (norm1 * norm2)
        return float(similarity)