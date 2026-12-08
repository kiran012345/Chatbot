"""PyMuPDF-based PDF validation and page-by-page text extraction."""

import re
from dataclasses import dataclass
from pathlib import Path
import pymupdf


class PDFProcessingError(Exception):
    """Raised when a PDF is invalid, corrupted, or password-protected."""


@dataclass(frozen=True)
class ExtractedPage:
    """Cleaned text content from a single non-empty PDF page."""

    page_number: int
    text: str


@dataclass(frozen=True)
class PDFExtractionResult:
    """Summary of PDF text extraction across all pages."""

    total_pages: int
    pages: list[ExtractedPage]
    requires_ocr: bool


class PDFProcessor:
    """Extracts Unicode text page-by-page using PyMuPDF while preserving page numbers."""

    @staticmethod
    def clean_page_text(raw_text: str) -> str:
        """Normalize excess whitespace while preserving paragraph boundaries."""
        if not raw_text:
            return ""

        # Normalize line endings
        normalized = raw_text.replace("\r\n", "\n").replace("\r", "\n")
        # Trim trailing spaces on lines and collapse spaces/tabs within lines
        lines = [re.sub(r"[ \t]+", " ", line).strip() for line in normalized.split("\n")]
        # Rejoin while collapsing 3+ consecutive blank lines into paragraph breaks
        rejoined = "\n".join(lines)
        rejoined = re.sub(r"\n{3,}", "\n\n", rejoined)
        return rejoined.strip()

    def extract_text(self, pdf_path: Path) -> PDFExtractionResult:
        """
        Validate and extract text page by page from a stored PDF file.

        Raises PDFProcessingError for malformed, unreadable, or password-protected PDFs.
        """
        try:
            with open(pdf_path, "rb") as f:
                header = f.read(5)
            if header != b"%PDF-":
                raise PDFProcessingError(
                    "Invalid PDF file format. The uploaded file does not have a valid PDF header."
                )
        except PDFProcessingError:
            raise
        except OSError as exc:
            raise PDFProcessingError("Unable to read the uploaded PDF file.") from exc

        try:
            doc = pymupdf.open(str(pdf_path))
        except Exception as exc:
            raise PDFProcessingError(
                "Corrupted or unreadable PDF file. Please verify the file and try again."
            ) from exc

        try:
            if doc.is_encrypted or getattr(doc, "needs_pass", False):
                raise PDFProcessingError(
                    "Password-protected PDFs are not supported. Please upload an unlocked PDF."
                )

            total_pages = len(doc)
            if total_pages == 0:
                raise PDFProcessingError("The uploaded PDF contains zero pages.")

            extracted_pages: list[ExtractedPage] = []
            for idx in range(total_pages):
                page = doc.load_page(idx)
                raw_text = page.get_text("text") or ""
                cleaned = self.clean_page_text(raw_text)
                if cleaned:
                    extracted_pages.append(
                        ExtractedPage(page_number=idx + 1, text=cleaned)
                    )

            requires_ocr = len(extracted_pages) == 0
            return PDFExtractionResult(
                total_pages=total_pages,
                pages=extracted_pages,
                requires_ocr=requires_ocr,
            )
        except PDFProcessingError:
            raise
        except Exception as exc:
            raise PDFProcessingError(
                "Failed to extract text from PDF. The document may be malformed."
            ) from exc
        finally:
            doc.close()


pdf_processor = PDFProcessor()
