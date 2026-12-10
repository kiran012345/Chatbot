import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import {
  deleteDocument,
  fetchDocuments,
  getDocumentViewUrl,
  reindexDocuments,
  searchKnowledgeBase,
  uploadDocuments,
} from "../services/documentService";

const CATEGORIES = [
  "Cooperative Laws",
  "Government Schemes",
  "PMFBY & Crop Insurance",
  "Agricultural Assistance",
  "Financial Literacy",
  "Notifications & Circulars",
  "General",
];

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatDate(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusBadge({ status }) {
  if (status === "indexed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="h-3 w-3" />
        Indexed
      </span>
    );
  }
  if (status === "ocr_required") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
        <AlertCircle className="h-3 w-3" />
        OCR Required
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
      <AlertCircle className="h-3 w-3" />
      {status || "Failed"}
    </span>
  );
}

export default function KnowledgeBasePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const fileInputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState({
    total_documents: 0,
    total_pages: 0,
    total_chunks: 0,
    vector_count: 0,
    vector_store_status: "empty",
  });
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [libraryError, setLibraryError] = useState("");

  // Upload state
  const [category, setCategory] = useState("Cooperative Laws");
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFeedback, setUploadFeedback] = useState([]);

  // Delete / Reindex state
  const [deletingId, setDeletingId] = useState(null);
  const [reindexing, setReindexing] = useState(false);

  // Search Preview state
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchResults, setSearchResults] = useState(null);

  const loadLibrary = useCallback(async () => {
    setLoadingDocs(true);
    setLibraryError("");
    try {
      const data = await fetchDocuments();
      setDocuments(data.documents || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setLibraryError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to fetch Knowledge Base documents."
      );
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const handleFilesSelected = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const clientErrors = [];
    const validFiles = [];

    for (const file of incoming) {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        clientErrors.push({
          filename: file.name,
          success: false,
          message: "Only PDF (.pdf) files are allowed.",
        });
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        clientErrors.push({
          filename: file.name,
          success: false,
          message: "Exceeds the 20 MB per-file size limit.",
        });
        continue;
      }
      validFiles.push(file);
    }

    if (!validFiles.length) {
      setUploadFeedback(clientErrors);
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadFeedback(clientErrors);

    try {
      const response = await uploadDocuments({
        files: validFiles,
        category,
        onUploadProgress: setUploadProgress,
      });

      const serverFeedback = (response.results || []).map((item) => ({
        filename: item.filename,
        success: item.success,
        message: item.success
          ? item.document?.status_message || "Uploaded and processed."
          : item.error || "Upload failed.",
      }));

      setUploadFeedback([...clientErrors, ...serverFeedback]);
      await loadLibrary();
    } catch (err) {
      setUploadFeedback([
        ...clientErrors,
        {
          filename: validFiles.map((f) => f.name).join(", "),
          success: false,
          message: err?.message || "Upload failed.",
        },
      ]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDelete = async (doc) => {
    setDeletingId(doc.document_id);
    setLibraryError("");
    try {
      await deleteDocument(doc.document_id);
      await loadLibrary();
    } catch (err) {
      setLibraryError(
        err?.response?.data?.detail || err?.message || "Failed to delete document."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleReindex = async () => {
    setReindexing(true);
    setLibraryError("");
    try {
      await reindexDocuments();
      await loadLibrary();
    } catch (err) {
      setLibraryError(
        err?.response?.data?.detail || err?.message || "Failed to rebuild index."
      );
    } finally {
      setReindexing(false);
    }
  };

  const handleSearchPreview = async (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setSearching(true);
    setSearchError("");
    try {
      const data = await searchKnowledgeBase({ query: trimmed, topK: 5 });
      setSearchResults(data);
    } catch (err) {
      setSearchResults(null);
      setSearchError(
        err?.response?.data?.detail || err?.message || "Search preview failed."
      );
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#123B65]/10 text-[#123B65]">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#123B65]">
                Document Knowledge Base (RAG)
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">
                Upload official cooperative laws, scheme guidelines, PMFBY
                documents, and circulars. Indexed PDFs power grounded, cited
                answers in the AI Assistant.
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={handleReindex}
              disabled={reindexing || loadingDocs}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#123B65] transition hover:bg-[#F5F7FA] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${reindexing ? "animate-spin" : ""}`} />
              <span>{reindexing ? "Rebuilding Index..." : "Rebuild Vector Index"}</span>
            </button>
          )}
        </div>
      </section>

      {/* Knowledge Base Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Documents"
          value={stats.total_documents}
          icon={FileText}
          subtitle="Stored in SQLite metadata"
          accent="navy"
        />
        <StatCard
          title="Total Pages"
          value={stats.total_pages}
          icon={Layers}
          subtitle="Extracted across PDFs"
          accent="teal"
        />
        <StatCard
          title="Total Indexed Chunks"
          value={stats.total_chunks}
          icon={Database}
          subtitle={`${stats.vector_count} vectors in FAISS`}
          accent="navy"
        />
        <StatCard
          title="Vector Database Status"
          value={stats.vector_store_status === "ready" ? "Ready" : "Empty"}
          icon={CheckCircle2}
          subtitle="FAISS IndexFlatIP (persistent)"
          accent="teal"
        />
      </section>

      {/* Upload Section */}
      {isAuthenticated ? (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#123B65]">
              Upload Official PDF Documents
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Supports multiple PDF uploads up to 20 MB per file.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#123B65]">
            <span>Category:</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={uploading}
              className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#0F9D91] focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Drag and Drop Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
            dragActive
              ? "border-[#0F9D91] bg-[#0F9D91]/5"
              : "border-slate-300 bg-[#F5F7FA]/70 hover:border-[#123B65]/40"
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#123B65]/10 text-[#123B65]">
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-[#0F9D91]" />
            ) : (
              <UploadCloud className="h-6 w-6" />
            )}
          </div>

          <p className="mt-3 text-sm font-semibold text-[#123B65]">
            {uploading
              ? "Uploading & indexing PDFs into FAISS..."
              : "Drag and drop PDF files here"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            or browse from your computer (max 20 MB per PDF)
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={(e) => handleFilesSelected(e.target.files)}
            className="hidden"
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 rounded-xl bg-[#0F9D91] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0b7d73] disabled:opacity-50"
          >
            Browse PDF Files
          </button>

          {uploading && (
            <div className="mt-4 w-full max-w-md">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#0F9D91] transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] font-medium text-slate-600">
                {uploadProgress < 100
                  ? `Uploading (${uploadProgress}%)...`
                  : "Extracting text, generating embeddings, and updating FAISS index..."}
              </p>
            </div>
          )}
        </div>

        {/* Upload Feedback Messages */}
        {uploadFeedback.length > 0 && (
          <div className="mt-4 space-y-2">
            {uploadFeedback.map((item, idx) => (
              <div
                key={`${item.filename}-${idx}`}
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                  item.success
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                {item.success ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                )}
                <div>
                  <span className="font-semibold">{item.filename}:</span>{" "}
                  <span>{item.message}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-[#123B65]">
              Sign in to upload cooperative documents
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Browsing existing verified knowledge-base PDFs and search preview remain open. Sign in to upload new files.
            </p>
          </div>
          <Link
            to="/login"
            className="rounded-xl bg-[#123B65] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e2e4f]"
          >
            Sign In
          </Link>
        </section>
      )}

      {/* Document Library */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#123B65]">
              Document Library
            </h3>
            <p className="text-xs text-slate-500">
              Manage uploaded PDFs, inspect processing status, or remove outdated
              documents.
            </p>
          </div>

          <button
            type="button"
            onClick={loadLibrary}
            disabled={loadingDocs}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-[#F5F7FA]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingDocs ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>

        {libraryError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{libraryError}</span>
          </div>
        )}

        {loadingDocs ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
            <span>Loading knowledge base documents...</span>
          </div>
        ) : documents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-[#F5F7FA] p-8 text-center text-sm text-slate-500">
            No documents uploaded yet. Upload a cooperative law or government scheme
            PDF above to enable document-grounded AI answers.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Document</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Uploaded</th>
                  <th className="py-3 pr-4">Pages / Chunks</th>
                  <th className="py-3 pr-4">Status</th>
                  {isAdmin && <th className="py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <tr key={doc.document_id} className="hover:bg-[#F5F7FA]/60">
                    <td className="py-3.5 pr-4">
                      <a
                        href={getDocumentViewUrl(doc.document_id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#123B65] hover:text-[#0F9D91] hover:underline"
                      >
                        <FileText className="h-4 w-4 shrink-0 text-[#0F9D91]" />
                        <span>{doc.original_filename}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {doc.document_id} • {formatBytes(doc.file_size_bytes)}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="rounded-full bg-[#123B65]/8 px-2.5 py-1 text-[11px] font-medium text-[#123B65]">
                        {doc.category}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 text-slate-600">
                      {formatDate(doc.uploaded_at)}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-700">
                      {doc.page_count} pages • {doc.chunk_count} chunks
                    </td>
                    <td className="py-3.5 pr-4">
                      <StatusBadge status={doc.processing_status} />
                      {doc.status_message && (
                        <p className="mt-1 max-w-[220px] text-[11px] text-slate-500">
                          {doc.status_message}
                        </p>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          disabled={deletingId === doc.document_id}
                          onClick={() => handleDelete(doc)}
                          aria-label={`Delete ${doc.original_filename}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                        >
                          {deletingId === doc.document_id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          <span>Delete</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Search Preview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-[#123B65]">
          Retrieval Search Preview
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Test a question in any supported language to inspect matching PDF excerpts
          and FAISS similarity scores directly.
        </p>

        <form onSubmit={handleSearchPreview} className="mt-4 flex flex-wrap gap-2">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Test retrieval query (e.g., cooperative registration requirements)..."
              className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] py-2.5 pr-4 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0F9D91] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={searching || !searchQuery.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0c2744] disabled:opacity-50"
          >
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span>{searching ? "Searching..." : "Test Retrieval"}</span>
          </button>
        </form>

        {searchError && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {searchError}
          </div>
        )}

        {searchResults && (
          <div className="mt-4 space-y-3">
            <p className="text-xs font-medium text-slate-600">
              Found <strong>{searchResults.total_matches}</strong> matching
              excerpt(s) above similarity threshold{" "}
              <code>{searchResults.threshold_used}</code>:
            </p>

            {searchResults.chunks.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                No sufficiently relevant excerpts were found in the indexed PDFs.
              </div>
            ) : (
              searchResults.chunks.map((chunk) => (
                <div
                  key={chunk.chunk_id}
                  className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={getDocumentViewUrl(chunk.document_id, chunk.page)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B65] hover:text-[#0F9D91] hover:underline"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#0F9D91]" />
                        <span>{chunk.document_name}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                        Page {chunk.page}
                      </span>
                    </div>

                    <span className="rounded-full bg-[#0F9D91]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F9D91]">
                      Similarity: {chunk.similarity.toFixed(3)}
                    </span>
                  </div>

                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                    {chunk.text}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
