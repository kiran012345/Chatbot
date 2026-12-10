"""Multilingual embedding generation using Sentence Transformers."""

import logging
import threading
import numpy as np

from app.utils.config import get_settings

logger = logging.getLogger(__name__)


class EmbeddingServiceError(Exception):
    """Raised when the embedding model cannot initialize or encode text."""


class EmbeddingService:
    """Singleton wrapper around paraphrase-multilingual-MiniLM-L12-v2."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._model = None
        self._model_name = get_settings().embedding_model_name

    @property
    def model_name(self) -> str:
        return self._model_name

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def _get_model(self):
        """Load the SentenceTransformer model once and reuse across requests."""
        if self._model is not None:
            return self._model

        with self._lock:
            if self._model is not None:
                return self._model

            try:
                import os
                from sentence_transformers import SentenceTransformer

                os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
                logger.info("Loading embedding model: %s", self._model_name)
                try:
                    self._model = SentenceTransformer(
                        self._model_name, local_files_only=True
                    )
                except Exception:
                    self._model = SentenceTransformer(self._model_name)
                return self._model
            except Exception as exc:
                logger.exception("Failed to initialize embedding model.")
                raise EmbeddingServiceError(
                    f"Failed to load multilingual embedding model '{self._model_name}'. "
                    "Ensure the model can be downloaded or cached locally."
                ) from exc

    def embed_texts(self, texts: list[str]) -> np.ndarray:
        """Generate L2-normalized float32 embeddings for a list of document chunks."""
        if not texts:
            return np.empty((0, 0), dtype=np.float32)

        model = self._get_model()
        try:
            vectors = model.encode(
                texts,
                batch_size=32,
                normalize_embeddings=True,
                convert_to_numpy=True,
                show_progress_bar=False,
            )
            return np.asarray(vectors, dtype=np.float32)
        except Exception as exc:
            logger.exception("Failed to generate document embeddings.")
            raise EmbeddingServiceError(
                "Failed to generate embeddings for the uploaded document chunks."
            ) from exc

    def embed_query(self, query: str) -> np.ndarray:
        """Generate a single L2-normalized float32 query vector of shape (1, dim)."""
        cleaned = query.strip()
        if not cleaned:
            raise EmbeddingServiceError("Query cannot be empty for embedding.")

        model = self._get_model()
        try:
            vector = model.encode(
                [cleaned],
                normalize_embeddings=True,
                convert_to_numpy=True,
                show_progress_bar=False,
            )
            return np.asarray(vector, dtype=np.float32)
        except Exception as exc:
            logger.exception("Failed to generate query embedding.")
            raise EmbeddingServiceError(
                "Failed to generate query embedding."
            ) from exc


embedding_service = EmbeddingService()
