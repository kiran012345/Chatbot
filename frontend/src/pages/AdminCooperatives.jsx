import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Archive,
  Building2,
  CheckCircle2,
  Edit3,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import VerificationBadge from "../components/VerificationBadge";
import {
  COOPERATIVE_CATEGORIES,
  VERIFICATION_STATUSES,
} from "../config/cooperativeI18n";
import {
  adminCreateCooperative,
  adminGetAuditLogs,
  adminListCooperatives,
  adminUpdateCooperative,
  adminUpdateServices,
  adminUpdateVerification,
  adminUploadCooperativeDocuments,
} from "../services/cooperativeService";

const REGISTRATION_STATUS_OPTIONS = [
  "Unverified / Demo",
  "Active",
  "Provisionally Registered",
  "Under Liquidation",
  "Inactive",
];

const EMPTY_FORM = {
  society_name: "",
  society_type: COOPERATIVE_CATEGORIES[0],
  registration_number: "",
  registration_date: "",
  registration_status: "Active",
  state: "",
  district: "",
  location: "",
  address: "",
  latitude: "",
  longitude: "",
  phone: "",
  email: "",
  website: "",
  description: "",
  official_source: "",
  servicesText: "",
};

export default function AdminCooperatives() {
  const [societies, setSocieties] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [includeArchived, setIncludeArchived] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  // Create / Edit Modal State
  const [showForm, setShowForm] = useState(false);
  const [editingSociety, setEditingSociety] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Selected society for Verification / Docs / Audit drawer
  const [selected, setSelected] = useState(null);
  const [verStatus, setVerStatus] = useState("Pending Verification");
  const [verNote, setVerNote] = useState("");
  const [verSource, setVerSource] = useState("");
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminListCooperatives({
        q: search || undefined,
        verification_status: statusFilter || undefined,
        include_archived: includeArchived,
        page: 1,
        page_size: 40,
      });
      setSocieties(data.societies || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err?.message || "Failed to load directory records.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, includeArchived]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const openCreate = () => {
    setEditingSociety(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (soc) => {
    setEditingSociety(soc);
    setForm({
      society_name: soc.society_name || "",
      society_type: soc.society_type || COOPERATIVE_CATEGORIES[0],
      registration_number: soc.registration_number || "",
      registration_date: soc.registration_date || "",
      registration_status: soc.registration_status || "Active",
      state: soc.state || "",
      district: soc.district || "",
      location: soc.location || "",
      address: soc.address || "",
      latitude: soc.latitude != null ? String(soc.latitude) : "",
      longitude: soc.longitude != null ? String(soc.longitude) : "",
      phone: soc.phone || "",
      email: soc.email || "",
      website: soc.website || "",
      description: soc.description || "",
      official_source: soc.official_source || "",
      servicesText: (soc.services || []).map((s) => s.service_name).join(", "),
    });
    setShowForm(true);
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    setError("");
    setFeedback("");
    setSaving(true);
    try {
      const lat = form.latitude.trim() ? Number(form.latitude) : null;
      const lon = form.longitude.trim() ? Number(form.longitude) : null;
      const serviceInputs = form.servicesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ service_name: name, service_description: "" }));

      const basePayload = {
        society_name: form.society_name,
        society_type: form.society_type,
        registration_number: form.registration_number.trim() || null,
        registration_date: form.registration_date.trim() || null,
        registration_status: form.registration_status,
        state: form.state,
        district: form.district,
        location: form.location.trim() || null,
        address: form.address.trim() || null,
        latitude: lat,
        longitude: lon,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        website: form.website.trim() || null,
        description: form.description,
        official_source: form.official_source.trim() || null,
      };

      if (editingSociety) {
        await adminUpdateCooperative(editingSociety.id, basePayload);
        if (serviceInputs.length > 0) {
          await adminUpdateServices(editingSociety.id, {
            replace: true,
            services: serviceInputs,
          });
        }
        setFeedback(`Updated '${form.society_name}'.`);
      } else {
        await adminCreateCooperative({
          ...basePayload,
          services: serviceInputs,
          is_demo_record: false,
        });
        setFeedback(`Created '${form.society_name}' cleanly.`);
      }
      setShowForm(false);
      loadRecords();
    } catch (err) {
      setError(err?.message || "Failed to save society record.");
    } finally {
      setSaving(false);
    }
  };

  const openInspector = async (soc) => {
    setSelected(soc);
    setVerStatus(soc.verification_status);
    setVerSource(soc.official_source || "");
    setVerNote("");
    setLoadingAudit(true);
    try {
      const logs = await adminGetAuditLogs(soc.id);
      setAuditLogs(logs || []);
    } catch {
      setAuditLogs([]);
    } finally {
      setLoadingAudit(false);
    }
  };

  const handleUpdateVerification = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setError("");
    setFeedback("");
    try {
      const updated = await adminUpdateVerification(selected.id, {
        verification_status: verStatus,
        official_source: verSource.trim() || null,
        note: verNote,
      });
      setSelected(updated);
      setFeedback(
        `Verification status for '${updated.society_name}' updated to ${updated.verification_status}.`
      );
      loadRecords();
      const logs = await adminGetAuditLogs(selected.id);
      setAuditLogs(logs || []);
    } catch (err) {
      setError(err?.message || "Failed to update verification.");
    }
  };

  const handleToggleArchive = async (soc) => {
    setError("");
    setFeedback("");
    try {
      const updated = await adminUpdateCooperative(soc.id, {
        is_archived: !soc.is_archived,
      });
      setFeedback(
        `${updated.society_name} ${updated.is_archived ? "archived" : "restored"}.`
      );
      loadRecords();
    } catch (err) {
      setError(err?.message || "Failed to toggle archive status.");
    }
  };

  const handleUploadDocs = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !selected) return;
    setUploadingDocs(true);
    setError("");
    setFeedback("");
    try {
      await adminUploadCooperativeDocuments(selected.id, files, true);
      setFeedback(`Uploaded ${files.length} document(s) cleanly.`);
      const logs = await adminGetAuditLogs(selected.id);
      setAuditLogs(logs || []);
    } catch (err) {
      setError(err?.message || "Failed to upload supporting documents.");
    } finally {
      setUploadingDocs(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#123B65] to-[#0F4C75] text-white rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-white/10 px-2.5 py-1 rounded-full mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F9D91]" />
            <span>Administrator Directory Governance</span>
          </div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#0F9D91]" />
            <span>Manage Cooperative Societies ({total})</span>
          </h1>
          <p className="text-xs text-slate-200 mt-1">
            Add/edit societies, update verification status, attach supporting documents, archive duplicates, and review audit logs.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] hover:bg-[#0c857b] px-4 py-2.5 text-xs font-semibold text-white transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Cooperative Society</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, reg no, state, or district..."
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Verification Statuses</option>
          {VERIFICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="rounded border-slate-300 text-[#0F9D91]"
          />
          <span>Show Archived</span>
        </label>

        <button
          type="button"
          onClick={loadRecords}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] text-white px-4 py-2 text-xs font-semibold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-2 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {feedback ? (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl p-4 flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {/* Create/Edit Modal */}
      {showForm ? (
        <div className="bg-white rounded-2xl border border-[#123B65]/20 shadow-md p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#123B65]">
              {editingSociety ? `Edit: ${editingSociety.society_name}` : "New Cooperative Society Record"}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveForm} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1">Society Name *</label>
              <input
                type="text"
                required
                minLength={3}
                value={form.society_name}
                onChange={(e) => setForm((f) => ({ ...f, society_name: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Category *</label>
              <select
                value={form.society_type}
                onChange={(e) => setForm((f) => ({ ...f, society_type: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {COOPERATIVE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">State *</label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">District *</label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Registration Number</label>
              <input
                type="text"
                value={form.registration_number}
                onChange={(e) => setForm((f) => ({ ...f, registration_number: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Registration Status</label>
              <select
                value={form.registration_status}
                onChange={(e) => setForm((f) => ({ ...f, registration_status: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {REGISTRATION_STATUS_OPTIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Phone (Public)</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Official Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Latitude (Optional)</label>
              <input
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Longitude (Optional)</label>
              <input
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Official Source</label>
              <input
                type="text"
                value={form.official_source}
                onChange={(e) => setForm((f) => ({ ...f, official_source: e.target.value }))}
                placeholder="e.g. State Cooperative Registrar Portal"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold text-slate-600 mb-1">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold text-slate-600 mb-1">Services (comma-separated)</label>
              <input
                type="text"
                value={form.servicesText}
                onChange={(e) => setForm((f) => ({ ...f, servicesText: e.target.value }))}
                placeholder="Agricultural credit, Fertilizer and seed distribution, Storage and warehousing"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold text-slate-600 mb-1">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] text-white px-5 py-2.5 text-xs font-semibold hover:bg-[#0e2e4f] disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{editingSociety ? "Save Changes" : "Create Society Record"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Main Directory Table + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading directory records...
            </div>
          ) : societies.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No cooperative directory records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                    <th className="py-3 px-4">Society</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Verification</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {societies.map((soc) => (
                    <tr
                      key={soc.id}
                      className={`hover:bg-slate-50 ${soc.is_archived ? "opacity-60" : ""}`}
                    >
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#123B65]">{soc.society_name}</p>
                        <p className="text-[11px] text-slate-500">{soc.society_type}</p>
                        {soc.is_archived ? (
                          <span className="inline-block mt-0.5 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold">
                            Archived
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {soc.district}, {soc.state}
                      </td>
                      <td className="py-3 px-4">
                        <VerificationBadge
                          status={soc.verification_status}
                          isDemoRecord={soc.is_demo_record}
                        />
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(soc)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-[#123B65] hover:bg-slate-100"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openInspector(soc)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#123B65] text-white px-2.5 py-1 font-semibold hover:bg-[#0e2e4f]"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Verify / Audit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleArchive(soc)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          <Archive className="w-3 h-3" />
                          {soc.is_archived ? "Restore" : "Archive"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Verification, Document Upload & Audit Drawer */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-5">
          {!selected ? (
            <div className="text-center py-10 text-xs text-slate-500">
              Select <strong>Verify / Audit</strong> on any society row to update verification status, upload supporting documents, or inspect change logs.
            </div>
          ) : (
            <>
              <div>
                <p className="text-[11px] font-semibold uppercase text-[#0F9D91]">
                  Selected Record
                </p>
                <h3 className="text-sm font-bold text-[#123B65]">
                  {selected.society_name}
                </h3>
              </div>

              <form onSubmit={handleUpdateVerification} className="space-y-3 border-t border-slate-100 pt-3 text-xs">
                <h4 className="font-bold text-[#123B65]">Verification Status</h4>
                <select
                  value={verStatus}
                  onChange={(e) => setVerStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  {VERIFICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={verSource}
                  onChange={(e) => setVerSource(e.target.value)}
                  placeholder="Authoritative official source / portal URL"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  type="text"
                  value={verNote}
                  onChange={(e) => setVerNote(e.target.value)}
                  placeholder="Verification audit note (optional)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0F9D91] hover:bg-[#0c857b] text-white py-2 font-semibold"
                >
                  Save Verification Status
                </button>
              </form>

              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                <h4 className="font-bold text-[#123B65]">Upload Supporting Documents</h4>
                <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-[#F5F7FA] px-3 py-3 cursor-pointer hover:border-[#0F9D91]">
                  <Upload className="w-4 h-4 text-[#0F9D91]" />
                  <span>{uploadingDocs ? "Uploading..." : "Select PDF / PNG / JPG"}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    multiple
                    disabled={uploadingDocs}
                    onChange={handleUploadDocs}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                <h4 className="font-bold text-[#123B65] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#0F9D91]" />
                  Audit Trail
                </h4>
                {loadingAudit ? (
                  <p className="text-slate-400">Loading audit logs...</p>
                ) : auditLogs.length === 0 ? (
                  <p className="text-slate-400">No audit history yet.</p>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span className="font-bold uppercase text-[#123B65]">{log.action}</span>
                          <span>{new Date(log.created_at).toLocaleDateString()}</span>
                        </div>
                        <p className="text-slate-700 mt-0.5">{log.change_summary}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">By: {log.changed_by}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
