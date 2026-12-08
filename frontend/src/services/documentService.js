import { apiClient } from "./api";

/**
 * Fetch all uploaded knowledge base documents and aggregate statistics.
 */
export async function fetchDocuments() {
  const response = await apiClient.get("/api/documents");
  return response.data;
}

/**
 * Upload one or more PDF files with optional progress callback.
 * @param {{
 *   files: File[],
 *   category: string,
 *   onUploadProgress?: (percent: number) => void
 * }} params
 */
export async function uploadDocuments({ files, category, onUploadProgress }) {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("files", file);
  });
  formData.append("category", category || "General");

  try {
    const response = await apiClient.post("/api/documents/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 120000,
      onUploadProgress: (event) => {
        if (!onUploadProgress || !event.total) return;
        const percent = Math.round((event.loaded * 100) / event.total);
        onUploadProgress(percent);
      },
    });
    return response.data;
  } catch (err) {
    if (!err.response) {
      throw new Error(
        "Cannot connect to the backend server at http://localhost:8000. Please ensure FastAPI is running."
      );
    }
    const detail = err.response?.data?.detail || "Failed to upload PDF documents.";
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }
}

/**
 * Delete a document and rebuild the FAISS index safely.
 */
export async function deleteDocument(documentId) {
  const response = await apiClient.delete(
    `/api/documents/${encodeURIComponent(documentId)}`
  );
  return response.data;
}

/**
 * Rebuild the FAISS vector index from stored PDFs.
 */
export async function reindexDocuments() {
  const response = await apiClient.post("/api/documents/reindex", null, {
    timeout: 120000,
  });
  return response.data;
}

/**
 * Test semantic retrieval against the FAISS knowledge base without invoking Gemini.
 */
export async function searchKnowledgeBase({ query, topK = 5, threshold = null }) {
  const payload = { query, top_k: topK };
  if (threshold !== null && threshold !== undefined) {
    payload.threshold = threshold;
  }
  const response = await apiClient.post("/api/documents/search-preview", payload, {
    timeout: 30000,
  });
  return response.data;
}

/**
 * Build a direct URL to view an uploaded PDF in the browser (optionally at a page).
 */
export function getDocumentViewUrl(documentId, page = null) {
  const base = apiClient.defaults.baseURL || "http://localhost:8000";
  const url = `${base}/api/documents/${encodeURIComponent(documentId)}/view`;
  return page ? `${url}#page=${page}` : url;
}
