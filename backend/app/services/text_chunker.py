"""Configurable page-aware text chunking preserving document metadata."""

from dataclasses import dataclass

from app.services.pdf_processor import ExtractedPage
from app.utils.config import get_settings


@dataclass(frozen=True)
class DocumentChunk:
    """A single text chunk with full source provenance metadata."""

    chunk_id: str
    document_id: str
    document_name: str
    page_number: int
    category: str
    text: str

    def to_dict(self) -> dict:
        return {
            "chunk_id": self.chunk_id,
            "document_id": self.document_id,
            "document_name": self.document_name,
            "page_number": self.page_number,
            "category": self.category,
            "text": self.text,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "DocumentChunk":
        return cls(
            chunk_id=data["chunk_id"],
            document_id=data["document_id"],
            document_name=data["document_name"],
            page_number=int(data["page_number"]),
            category=data["category"],
            text=data["text"],
        )


class TextChunker:
    """Splits page text into overlapping chunks without crossing page boundaries."""

    def __init__(self, chunk_size: int | None = None, chunk_overlap: int | None = None) -> None:
        settings = get_settings()
        self.chunk_size = chunk_size if chunk_size is not None else settings.chunk_size
        self.chunk_overlap = chunk_overlap if chunk_overlap is not None else settings.chunk_overlap
        if self.chunk_overlap >= self.chunk_size:
            raise ValueError("chunk_overlap must be smaller than chunk_size.")

    def _split_page_text(self, text: str) -> list[str]:
        """Split a single page's text into chunks of ~chunk_size with ~chunk_overlap."""
        cleaned = text.strip()
        if not cleaned:
            return []
        if len(cleaned) <= self.chunk_size:
            return [cleaned]

        chunks: list[str] = []
        start = 0
        text_len = len(cleaned)

        while start < text_len:
            end = min(start + self.chunk_size, text_len)
            if end < text_len:
                # Prefer breaking at paragraph, newline, sentence, or space boundary
                window = cleaned[start:end]
                split_offset = -1
                for sep in ("\n\n", "\n", ". ", "। ", " "):
                    pos = window.rfind(sep)
                    if pos >= int(self.chunk_size * 0.45):
                        split_offset = pos + len(sep)
                        break
                if split_offset > 0:
                    end = start + split_offset

            piece = cleaned[start:end].strip()
            if piece:
                chunks.append(piece)

            if end >= text_len:
                break

            next_start = max(end - self.chunk_overlap, start + 1)
            start = next_start

        return chunks

    def chunk_pages(
        self,
        document_id: str,
        document_name: str,
        category: str,
        pages: list[ExtractedPage],
    ) -> list[DocumentChunk]:
        """Create metadata-rich chunks per page without combining unrelated pages."""
        all_chunks: list[DocumentChunk] = []
        chunk_counter = 1

        for page in pages:
            page_pieces = self._split_page_text(page.text)
            for piece in page_pieces:
                chunk_id = f"{document_id}_p{page.page_number}_c{chunk_counter}"
                all_chunks.append(
                    DocumentChunk(
                        chunk_id=chunk_id,
                        document_id=document_id,
                        document_name=document_name,
                        page_number=page.page_number,
                        category=category,
                        text=piece,
                    )
                )
                chunk_counter += 1

        return all_chunks


text_chunker = TextChunker()
