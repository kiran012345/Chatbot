import { useRef, useState } from "react";
import { AlertCircle, FileText, Paperclip, Trash2, UploadCloud } from "lucide-react";

const ALLOWED_EXTS = [".pdf", ".jpg", ".jpeg", ".png"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Validated PDF/JPG/JPEG/PNG attachment selector (max 5 MB per file).
 */
export default function GrievanceAttachmentUpload({
  files,
  onChange,
  label = "Supporting Documents / Images (Optional)",
}) {
  const inputRef = useRef(null);
  const [validationError, setValidationError] = useState("");

  const handleSelected = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    setValidationError("");
    const accepted = [...files];
    const errors = [];

    for (const file of incoming) {
      const lower = file.name.toLowerCase();
      const validExt = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
      if (!validExt) {
        errors.push(`"${file.name}" rejected: only PDF, JPG, JPEG, and PNG are allowed.`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        errors.push(`"${file.name}" rejected: exceeds 5 MB limit.`);
        continue;
      }
      if (file.size === 0) {
        errors.push(`"${file.name}" rejected: file is empty.`);
        continue;
      }
      if (!accepted.some((f) => f.name === file.name && f.size === file.size)) {
        accepted.push(file);
      }
    }

    if (errors.length) {
      setValidationError(errors.join(" "));
    }
    onChange(accepted);
    if (inputRef.current) inputRef.current.value = "";
  };

  const removeAt = (idx) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-[#123B65]">
        {label}
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-[#F5F7FA] p-3.5">
        <div className="flex items-center gap-2.5 text-xs text-slate-600">
          <UploadCloud className="h-5 w-5 shrink-0 text-[#0F9D91]" />
          <span>Allowed: PDF, JPG, JPEG, PNG (max 5 MB per file)</span>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(e) => handleSelected(e.target.files)}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#123B65] hover:border-[#0F9D91]"
        >
          <Paperclip className="h-3.5 w-3.5 text-[#0F9D91]" />
          <span>Attach File</span>
        </button>
      </div>

      {validationError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <span className="inline-flex items-center gap-2 truncate font-medium text-[#123B65]">
                <FileText className="h-3.5 w-3.5 shrink-0 text-[#0F9D91]" />
                <span className="truncate">{file.name}</span>
                <span className="text-[11px] text-slate-400">
                  ({formatBytes(file.size)})
                </span>
              </span>
              <button
                type="button"
                onClick={() => removeAt(idx)}
                aria-label={`Remove ${file.name}`}
                className="rounded p-1 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
