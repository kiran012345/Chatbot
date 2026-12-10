"""Persistent FAISS IndexFlatIP vector store with synchronized chunk metadata."""

import json
import logging
import threading
from pathlib import Path
import faiss
import numpy as np

from app.services.text_chunker import DocumentChunk
from app.utils.config import get_settings

logger = logging.getLogger(__name__)


class VectorStoreError(Exception):
    """Raised when FAISS index operations fail."""


class FAISSVectorStore:
    """Manages persistent FAISS IndexFlatIP storage and chunk metadata."""

    def __init__(self) -> None:
        settings = get_settings()
        self._lock = threading.RLock()
        self._index_path: Path = settings.faiss_index_dir / "index.faiss"
        self._metadata_path: Path = settings.metadata_dir / "chunks.json"
        self._index: faiss.IndexFlatIP | None = None
        self._chunks: list[DocumentChunk] = []
        self._load_from_disk()

    def _ensure_dirs(self) -> None:
        self._index_path.parent.mkdir(parents=True, exist_ok=True)
        self._metadata_path.parent.mkdir(parents=True, exist_ok=True)

    def _load_from_disk(self) -> None:
        """Load persisted FAISS index and chunk metadata on startup."""
        with self._lock:
            self._ensure_dirs()
            if self._index_path.exists() and self._metadata_path.exists():
                try:
                    loaded_index = faiss.read_index(str(self._index_path))
                    with open(self._metadata_path, "r", encoding="utf-8") as f:
                        raw_chunks = json.load(f)
                    loaded_chunks = [DocumentChunk.from_dict(item) for item in raw_chunks]

                    if loaded_index.ntotal == len(loaded_chunks):
                        self._index = loaded_index
                        self._chunks = loaded_chunks
                        logger.info(
                            "Loaded FAISS index with %d vectors from disk.",
                            self._index.ntotal,
                        )
                        return
                    logger.warning(
                        "FAISS vector count (%d) mismatches metadata count (%d); starting clean.",
                        loaded_index.ntotal,
                        len(loaded_chunks),
                    )
                except Exception:
                    logger.exception("Failed to load FAISS index from disk; starting empty.")

            self._index = None
            self._chunks = []

    def _save_to_disk(self) -> None:
        """Persist current FAISS index and chunk metadata safely."""
        self._ensure_dirs()
        tmp_meta = self._metadata_path.with_suffix(".tmp")
        with open(tmp_meta, "w", encoding="utf-8") as f:
            json.dump([c.to_dict() for c in self._chunks], f, ensure_ascii=False, indent=2)
        tmp_meta.replace(self._metadata_path)

        if self._index is not None and self._index.ntotal > 0:
            tmp_index = self._index_path.with_suffix(".tmp")
            faiss.write_index(self._index, str(tmp_index))
            tmp_index.replace(self._index_path)
        elif self._index_path.exists():
            self._index_path.unlink()

    @property
    def total_vectors(self) -> int:
        with self._lock:
            return int(self._index.ntotal) if self._index is not None else 0

    @property
    def status(self) -> str:
        with self._lock:
            return "ready" if self.total_vectors > 0 else "empty"

    def has_document(self, document_id: str) -> bool:
        with self._lock:
            return any(chunk.document_id == document_id for chunk in self._chunks)

    def add_document_chunks(
        self,
        document_id: str,
        chunks: list[DocumentChunk],
        embeddings: np.ndarray,
    ) -> None:
        """Add embeddings and metadata for a document, avoiding duplicate indexing."""
        if not chunks:
            return
        if len(chunks) != embeddings.shape[0]:
            raise VectorStoreError("Chunk count does not match embedding row count.")

        with self._lock:
            # Remove any existing vectors for this document_id first to prevent duplicates
            if self.has_document(document_id):
                self.remove_document(document_id)

            dim = int(embeddings.shape[1])
            if self._index is None:
                self._index = faiss.IndexFlatIP(dim)
            elif self._index.d != dim:
                raise VectorStoreError(
                    f"Embedding dimension {dim} does not match index dimension {self._index.d}."
                )

            vectors = np.ascontiguousarray(embeddings, dtype=np.float32)
            self._index.add(vectors)
            self._chunks.extend(chunks)
            self._save_to_disk()

    def remove_document(self, document_id: str) -> int:
        """Remove all chunks belonging to document_id and rebuild the FAISS index."""
        with self._lock:
            if not self._chunks or self._index is None:
                return 0

            keep_indices: list[int] = []
            kept_chunks: list[DocumentChunk] = []
            removed = 0

            for idx, chunk in enumerate(self._chunks):
                if chunk.document_id == document_id:
                    removed += 1
                else:
                    keep_indices.append(idx)
                    kept_chunks.append(chunk)

            if removed == 0:
                return 0

            if not kept_chunks:
                self._index = None
                self._chunks = []
            else:
                dim = self._index.d
                kept_vectors = np.vstack(
                    [self._index.reconstruct(idx) for idx in keep_indices]
                ).astype(np.float32)
                new_index = faiss.IndexFlatIP(dim)
                new_index.add(np.ascontiguousarray(kept_vectors))
                self._index = new_index
                self._chunks = kept_chunks

            self._save_to_disk()
            return removed

    def rebuild(self, chunks: list[DocumentChunk], embeddings: np.ndarray) -> None:
        """Completely rebuild the FAISS index from scratch."""
        with self._lock:
            if not chunks or embeddings.size == 0:
                self._index = None
                self._chunks = []
                self._save_to_disk()
                return

            if len(chunks) != embeddings.shape[0]:
                raise VectorStoreError("Chunk count does not match embedding count during rebuild.")

            dim = int(embeddings.shape[1])
            new_index = faiss.IndexFlatIP(dim)
            new_index.add(np.ascontiguousarray(embeddings, dtype=np.float32))
            self._index = new_index
            self._chunks = list(chunks)
            self._save_to_disk()

    def search(self, query_embedding: np.ndarray, top_k: int = 5) -> list[tuple[float, DocumentChunk]]:
        """Search the FAISS index safely and return (score, DocumentChunk) pairs."""
        with self._lock:
            if self._index is None or self._index.ntotal == 0 or not self._chunks:
                return []

            k = min(max(top_k, 1), int(self._index.ntotal))
            query = np.ascontiguousarray(query_embedding, dtype=np.float32)
            scores, indices = self._index.search(query, k)

            results: list[tuple[float, DocumentChunk]] = []
            for score, idx in zip(scores[0], indices[0]):
                if idx < 0 or idx >= len(self._chunks):
                    continue
                results.append((float(score), self._chunks[idx]))
            return results


vector_store = FAISSVectorStore()
