"""Semantic retrieval over indexed cooperative governance & legal PDFs."""

from dataclasses import dataclass

from app.services.embedding_service import embedding_service
from app.services.vector_store import vector_store
from app.utils.config import get_settings


@dataclass(frozen=True)
class RetrievedChunk:
    """A retrieved chunk passing the configured similarity threshold."""

    chunk_id: str
    document_id: str
    document_name: str
    page: int
    category: str
    similarity: float
    text: str


class RetrievalService:
    """Embeds user questions and retrieves top relevant chunks from FAISS."""

    def retrieve(
        self,
        query: str,
        top_k: int | None = None,
        similarity_threshold: float | None = None,
    ) -> list[RetrievedChunk]:
        """Return relevant chunks above the similarity threshold, ordered by score."""
        settings = get_settings()
        k = top_k if top_k is not None else settings.retrieval_top_k
        threshold = (
            similarity_threshold
            if similarity_threshold is not None
            else settings.retrieval_similarity_threshold
        )

        if vector_store.total_vectors == 0:
            return []

        query_vector = embedding_service.embed_query(query)
        raw_hits = vector_store.search(query_vector, top_k=k)

        filtered: list[RetrievedChunk] = []
        for score, chunk in raw_hits:
            if score < threshold:
                continue
            filtered.append(
                RetrievedChunk(
                    chunk_id=chunk.chunk_id,
                    document_id=chunk.document_id,
                    document_name=chunk.document_name,
                    page=chunk.page_number,
                    category=chunk.category,
                    similarity=round(score, 4),
                    text=chunk.text,
                )
            )

        filtered.sort(key=lambda item: item.similarity, reverse=True)
        return filtered


retrieval_service = RetrievalService()
