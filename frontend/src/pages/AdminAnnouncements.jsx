import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Archive,
  KeyRound,
  Loader2,
  Megaphone,
  Plus,
  Send,
  ShieldCheck,
} from "lucide-react";
import { VOICE_SUPPORTED_LANGUAGES } from "../config/languages";
import {
  adminArchiveAnnouncement,
  adminCreateAnnouncement,
  adminEditAnnouncement,
  adminListAnnouncements,
  adminPublishAnnouncement,
} from "../services/announcementService";
import { checkAdminAuthStatus, loginAdmin } from "../services/grievanceService";

const CATEGORIES = [
  "Cooperative Governance",
  "Government Schemes",
  "Legal & Knowledge Base",
  "Platform Updates",
];

const AUDIENCES = [
  "All users",
  "Farmers",
  "Cooperative society members",
  "State / District",
];

const PRIORITIES = ["Normal", "Important", "Urgent"];

export default function AdminAnnouncements() {
  const [authStatus, setAuthStatus] = useState({
    loading: true,
    configured: false,
    authenticated: false,
    subject: "",
  });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [accessKey, setAccessKey] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  // Create / Edit Form
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState("Normal");
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [targetState, setTargetState] = useState("");
  const [targetDistrict, setTargetDistrict] = useState("");
  const [language, setLanguage] = useState("en");
  const [officialUrl, setOfficialUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await checkAdminAuthStatus();
      setAuthStatus({
        loading: false,
        configured: Boolean(data.configured),
        authenticated: Boolean(data.authenticated_as_admin),
        subject: data.subject || "",
      });
    } catch {
      setAuthStatus({
        loading: false,
        configured: false,
        authenticated: false,
        subject: "",
      });
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const loadAll = useCallback(async () => {
    if (!authStatus.authenticated) return;
    setLoading(true);
    setError("");
    try {
      const data = await adminListAnnouncements();
      setItems(data.items || []);
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Unable to load admin announcements."
      );
    } finally {
      setLoading(false);
    }
  }, [authStatus.authenticated]);

  useEffect(() => {
    if (authStatus.authenticated) {
      loadAll();
    }
  }, [authStatus.authenticated, loadAll]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    try {
      await loginAdmin({ username, password, accessKey });
      setPassword("");
      setAccessKey("");
      await refreshAuth();
    } catch (err) {
      setLoginError(
        err?.response?.data?.detail || "Administrator authentication failed."
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setCategory(CATEGORIES[0]);
    setPriority("Normal");
    setAudience(AUDIENCES[0]);
    setTargetState("");
    setTargetDistrict("");
    setLanguage("en");
    setOfficialUrl("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setFeedback("");

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      target_audience: audience,
      target_state: targetState.trim() || null,
      target_district: targetDistrict.trim() || null,
      language,
      official_source_url: officialUrl.trim() || null,
    };

    try {
      if (editingId) {
        await adminEditAnnouncement(editingId, payload);
        setFeedback("Announcement updated.");
      } else {
        await adminCreateAnnouncement(payload);
        setFeedback("Draft announcement created. Publish it when ready.");
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to save announcement.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (id) => {
    setError("");
    setFeedback("");
    try {
      await adminPublishAnnouncement(id);
      setFeedback("Announcement published and live alerts dispatched.");
      await loadAll();
    } catch (err) {
      setError(err?.response?.data?.detail || "Publish failed.");
    }
  };

  const handleArchive = async (id) => {
    setError("");
    setFeedback("");
    try {
      await adminArchiveAnnouncement(id);
      setFeedback("Announcement archived.");
      await loadAll();
    } catch (err) {
      setError(err?.response?.data?.detail || "Archive failed.");
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setPriority(item.priority);
    setAudience(item.target_audience);
    setTargetState(item.target_state || "");
    setTargetDistrict(item.target_district || "");
    setLanguage(item.language || "en");
    setOfficialUrl(item.official_source_url || "");
  };

  if (authStatus.loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
        <span>Checking administrator authentication...</span>
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#123B65] text-white">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#123B65]">
              Admin Announcements Sign-In
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Only authorized administrators can create, publish, or archive
              announcements.
            </p>
          </div>
        </div>

        {!authStatus.configured && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Configure <code>ADMIN_USERNAME</code> and{" "}
            <code>ADMIN_PASSWORD_HASH</code> (or <code>ADMIN_ACCESS_KEY</code>)
            in <code>backend/.env</code> first.
          </div>
        )}

        {loginError && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {loginError}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-4 space-y-3">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Admin username"
            className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
          <input
            type="password"
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            placeholder="Or Admin Access Key (if configured)"
            className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={loginBusy || !authStatus.configured}
            className="w-full rounded-xl bg-[#123B65] py-2.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            {loginBusy ? "Verifying..." : "Sign In"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#123B65] text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#123B65]">
              Admin Announcements Management
            </h2>
            <p className="text-xs text-slate-500">
              Create, edit, publish, and archive official alerts ({authStatus.subject})
            </p>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Create / Edit Announcement Form */}
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#123B65]">
            <Plus className="h-4 w-4 text-[#0F9D91]" />
            <span>
              {editingId ? "Edit Announcement" : "Create New Announcement"}
            </span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement Title"
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm sm:col-span-2"
          />

          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Announcement message and instructions..."
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm sm:col-span-2"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                Priority: {p}
              </option>
            ))}
          </select>

          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium"
          >
            {AUDIENCES.map((a) => (
              <option key={a} value={a}>
                Audience: {a}
              </option>
            ))}
          </select>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium"
          >
            {VOICE_SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                Language: {l.nativeName}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={targetState}
            onChange={(e) => setTargetState(e.target.value)}
            placeholder="Target State (optional)"
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs"
          />

          <input
            type="text"
            value={targetDistrict}
            onChange={(e) => setTargetDistrict(e.target.value)}
            placeholder="Target District (optional)"
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs"
          />

          <input
            type="url"
            value={officialUrl}
            onChange={(e) => setOfficialUrl(e.target.value)}
            placeholder="Official Reference URL (https://..., optional)"
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs sm:col-span-2"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-[#123B65] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0c2744] disabled:opacity-50"
        >
          {saving
            ? "Saving..."
            : editingId
              ? "Save Changes"
              : "Save Draft Announcement"}
        </button>
      </form>

      {/* Announcements List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-[#123B65]">
          <Megaphone className="h-4 w-4 text-[#0F9D91]" />
          <span>All Announcements ({items.length})</span>
        </h3>

        {loading ? (
          <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
            <span>Loading...</span>
          </div>
        ) : items.length === 0 ? (
          <p className="text-xs text-slate-500">No announcements created yet.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        item.publication_status === "published"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.publication_status === "archived"
                            ? "bg-slate-200 text-slate-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.publication_status}
                    </span>
                    <span className="text-xs font-semibold text-[#123B65]">
                      {item.title}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {item.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#123B65]"
                  >
                    Edit
                  </button>
                  {item.publication_status !== "published" && (
                    <button
                      type="button"
                      onClick={() => handlePublish(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F9D91] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Send className="h-3 w-3" />
                      <span>Publish</span>
                    </button>
                  )}
                  {item.publication_status !== "archived" && (
                    <button
                      type="button"
                      onClick={() => handleArchive(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      <Archive className="h-3 w-3" />
                      <span>Archive</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
