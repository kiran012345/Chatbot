import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  KeyRound,
  Loader2,
  LogOut,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import GrievanceStatusBadge from "../components/GrievanceStatusBadge";
import GrievanceTimeline from "../components/GrievanceTimeline";
import StatCard from "../components/StatCard";
import {
  GRIEVANCE_CATEGORIES,
  GRIEVANCE_STATUSES,
} from "../config/grievanceI18n";
import {
  adminAddGrievanceRemark,
  adminAssignGrievance,
  adminGetGrievanceDetail,
  adminListGrievances,
  adminUpdateGrievanceStatus,
  checkAdminAuthStatus,
  downloadGrievanceAttachment,
  loginAdmin,
  logoutAdmin,
} from "../services/grievanceService";

export default function AdminGrievances() {
  const [authStatus, setAuthStatus] = useState({
    loading: true,
    configured: false,
    authenticated: false,
    subject: "",
  });

  // Login form state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [accessKey, setAccessKey] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Admin dashboard state
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    under_review: 0,
    assigned: 0,
    in_progress: 0,
    resolved: 0,
    rejected: 0,
    closed: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stateFilter, setStateFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState("");

  // Selected grievance detail & actions
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [assignDept, setAssignDept] = useState("");
  const [assignOfficer, setAssignOfficer] = useState("");
  const [newStatus, setNewStatus] = useState("Under Review");
  const [statusRemark, setStatusRemark] = useState("");
  const [resolutionRemark, setResolutionRemark] = useState("");
  const [remarkVisibility, setRemarkVisibility] = useState("public");
  const [standaloneRemark, setStandaloneRemark] = useState("");
  const [standaloneVisibility, setStandaloneVisibility] = useState("internal");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [confirmCriticalStatus, setConfirmCriticalStatus] = useState(false);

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

  const loadAdminList = useCallback(async () => {
    if (!authStatus.authenticated) return;
    setLoadingList(true);
    setListError("");
    try {
      const data = await adminListGrievances({
        status: statusFilter,
        category: categoryFilter,
        state: stateFilter,
        district: districtFilter,
        search,
        page,
        pageSize: 15,
      });
      setItems(data.items || []);
      setTotal(data.total || 0);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        logoutAdmin();
        await refreshAuth();
      } else {
        setListError(
          err?.response?.data?.detail || "Unable to load admin grievances."
        );
      }
    } finally {
      setLoadingList(false);
    }
  }, [
    authStatus.authenticated,
    statusFilter,
    categoryFilter,
    stateFilter,
    districtFilter,
    search,
    page,
    refreshAuth,
  ]);

  useEffect(() => {
    if (authStatus.authenticated) {
      const t = setTimeout(loadAdminList, 150);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [authStatus.authenticated, loadAdminList]);

  const openDetail = async (id) => {
    setLoadingDetail(true);
    setActionFeedback("");
    setConfirmCriticalStatus(false);
    try {
      const data = await adminGetGrievanceDetail(id);
      setSelectedDetail(data);
      setAssignDept(data.assigned_department || data.ai_suggested_department || "");
      setAssignOfficer(data.assigned_officer || "");
      setNewStatus(data.current_status);
      setResolutionRemark(data.resolution_remarks || "");
    } catch (err) {
      setListError(err?.response?.data?.detail || "Unable to fetch details.");
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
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
      setLoginLoading(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedDetail || !assignDept.trim()) return;
    setActionBusy(true);
    setActionFeedback("");
    try {
      const updated = await adminAssignGrievance(selectedDetail.id, {
        assigned_department: assignDept.trim(),
        assigned_officer: assignOfficer.trim() || null,
      });
      setSelectedDetail(updated);
      setNewStatus(updated.current_status);
      setActionFeedback("Grievance assigned successfully.");
      await loadAdminList();
    } catch (err) {
      setActionFeedback(err?.response?.data?.detail || "Assignment failed.");
    } finally {
      setActionBusy(false);
    }
  };

  const executeStatusUpdate = async () => {
    if (!selectedDetail || !statusRemark.trim()) return;
    setActionBusy(true);
    setActionFeedback("");
    setConfirmCriticalStatus(false);
    try {
      const updated = await adminUpdateGrievanceStatus(selectedDetail.id, {
        new_status: newStatus,
        remarks: statusRemark.trim(),
        resolution_remarks: resolutionRemark.trim() || null,
        visibility: remarkVisibility,
      });
      setSelectedDetail(updated);
      setStatusRemark("");
      setActionFeedback(`Status updated to ${newStatus}.`);
      await loadAdminList();
    } catch (err) {
      setActionFeedback(err?.response?.data?.detail || "Status update failed.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusSubmit = (e) => {
    e.preventDefault();
    if (!statusRemark.trim()) {
      setActionFeedback("Please enter update remarks before changing status.");
      return;
    }
    if (["Resolved", "Rejected", "Closed"].includes(newStatus)) {
      setConfirmCriticalStatus(true);
      return;
    }
    executeStatusUpdate();
  };

  const handleAddRemark = async (e) => {
    e.preventDefault();
    if (!selectedDetail || !standaloneRemark.trim()) return;
    setActionBusy(true);
    setActionFeedback("");
    try {
      const updated = await adminAddGrievanceRemark(selectedDetail.id, {
        remarks: standaloneRemark.trim(),
        visibility: standaloneVisibility,
      });
      setSelectedDetail(updated);
      setStandaloneRemark("");
      setActionFeedback("Remark recorded in history.");
    } catch (err) {
      setActionFeedback(err?.response?.data?.detail || "Failed to add remark.");
    } finally {
      setActionBusy(false);
    }
  };

  if (authStatus.loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
        <span>Verifying administrator session...</span>
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <div className="mx-auto max-w-lg space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#123B65] text-white">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#123B65]">
                Administrator Grievance Portal
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Protected route. Sign in using administrator credentials
                configured in <code>backend/.env</code>.
              </p>
            </div>
          </div>

          {!authStatus.configured && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <p className="font-bold">Admin Credentials Not Yet Configured</p>
              <p className="mt-1 leading-relaxed">
                No hardcoded admin password exists. Set{" "}
                <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD_HASH</code>{" "}
                (or <code>ADMIN_ACCESS_KEY</code>) in <code>backend/.env</code>{" "}
                and restart the backend. See README for hash generation command.
              </p>
            </div>
          )}

          {loginError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#123B65]">
                Admin Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Configured ADMIN_USERNAME"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123B65]">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Configured administrator password"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="mx-3 text-[11px] font-semibold text-slate-400">
                OR ACCESS KEY
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123B65]">
                Admin Access Key (if configured)
              </label>
              <input
                type="password"
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                placeholder="Configured ADMIN_ACCESS_KEY"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading || !authStatus.configured}
              className="w-full rounded-xl bg-[#123B65] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0c2744] disabled:opacity-50"
            >
              {loginLoading ? "Verifying..." : "Sign In as Administrator"}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#123B65] text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#123B65]">
              Admin Grievance Management Dashboard
            </h2>
            <p className="text-xs text-slate-500">
              Signed in as <strong>{authStatus.subject}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            logoutAdmin();
            setSelectedDetail(null);
            refreshAuth();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F5F7FA]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </section>

      {/* Admin Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="All Grievances"
          value={stats.total}
          icon={ClipboardList}
          subtitle="Total registered in DB"
          accent="navy"
        />
        <StatCard
          title="Pending / Assigned"
          value={stats.submitted + stats.under_review + stats.assigned + stats.in_progress}
          icon={UserCheck}
          subtitle="Active workflow queue"
          accent="teal"
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          icon={CheckCircle2}
          subtitle="Closed with resolution"
          accent="navy"
        />
        <StatCard
          title="Rejected"
          value={stats.rejected}
          icon={AlertCircle}
          subtitle="Rejected with reason"
          accent="teal"
        />
      </section>

      {/* Search & Filters */}
      <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Tracking ID or subject..."
            className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] py-2 pr-3 pl-9 text-xs focus:border-[#0F9D91] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium"
        >
          <option value="All">All Statuses</option>
          {GRIEVANCE_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium"
        >
          <option value="All">All Categories</option>
          {GRIEVANCE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <input
            type="text"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            placeholder="State..."
            className="w-1/2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-2.5 py-2 text-xs"
          />
          <input
            type="text"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            placeholder="District..."
            className="w-1/2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-2.5 py-2 text-xs"
          />
        </div>
      </section>

      {listError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {listError}
        </div>
      )}

      {/* Split View: Table + Detail Management Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-6">
          <h3 className="mb-3 text-sm font-bold text-[#123B65]">
            Grievance Queue ({total})
          </h3>

          {loadingList ? (
            <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
              <span>Loading grievances...</span>
            </div>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No grievances match the current filters.
            </p>
          ) : (
            <div className="space-y-2">
              {items.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => openDetail(g.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    selectedDetail?.id === g.id
                      ? "border-[#0F9D91] bg-[#0F9D91]/5"
                      : "border-slate-200 bg-[#F5F7FA]/70 hover:border-[#123B65]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#123B65] px-2 py-0.5 text-[10px] font-bold text-white">
                      {g.tracking_id}
                    </span>
                    <GrievanceStatusBadge status={g.current_status} />
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#123B65]">
                    {g.subject}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {g.category} • {g.district}, {g.state}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected Grievance Management Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          {loadingDetail ? (
            <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
              <span>Loading grievance details...</span>
            </div>
          ) : !selectedDetail ? (
            <p className="py-12 text-center text-xs text-slate-500">
              Select a grievance from the queue to inspect attachments, AI
              translation/summary, assign officers, or update status.
            </p>
          ) : (
            <div className="space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded bg-[#123B65] px-2.5 py-1 text-xs font-bold text-white">
                    {selectedDetail.tracking_id}
                  </span>
                  <GrievanceStatusBadge status={selectedDetail.current_status} />
                </div>
                <h3 className="mt-2 text-base font-bold text-[#123B65]">
                  {selectedDetail.subject}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedDetail.category} • {selectedDetail.district},{" "}
                  {selectedDetail.state}
                </p>
              </div>

              {actionFeedback && (
                <div className="rounded-xl border border-[#0F9D91]/30 bg-[#0F9D91]/10 px-3.5 py-2 text-xs font-medium text-[#123B65]">
                  {actionFeedback}
                </div>
              )}

              <div className="space-y-2 text-xs">
                <p className="font-semibold text-slate-500">
                  Original Complaint ({selectedDetail.preferred_language.toUpperCase()}):
                </p>
                <p className="whitespace-pre-line rounded-xl bg-[#F5F7FA] p-3 text-slate-800">
                  {selectedDetail.description}
                </p>

                {(selectedDetail.ai_translated_summary || selectedDetail.ai_summary) && (
                  <div className="rounded-xl border border-[#0F9D91]/20 bg-[#0F9D91]/5 p-3">
                    <p className="flex items-center gap-1 font-bold text-[#123B65]">
                      <Sparkles className="h-3.5 w-3.5 text-[#0F9D91]" />
                      <span>AI Summary &amp; Admin Translation</span>
                    </p>
                    {selectedDetail.ai_translated_summary && (
                      <p className="mt-1 text-slate-700">
                        <strong>English Summary:</strong>{" "}
                        {selectedDetail.ai_translated_summary}
                      </p>
                    )}
                    {selectedDetail.ai_summary && (
                      <p className="mt-1 text-slate-600">
                        <strong>Original-Language Summary:</strong>{" "}
                        {selectedDetail.ai_summary}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {selectedDetail.attachments?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#123B65]">
                    Attachments
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedDetail.attachments.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() =>
                          downloadGrievanceAttachment(
                            selectedDetail.id,
                            att.id,
                            att.original_filename,
                            true
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-xs font-medium text-[#123B65] hover:border-[#0F9D91]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#0F9D91]" />
                        <span>{att.original_filename}</span>
                        <Download className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Assign Department & Officer */}
              <form
                onSubmit={handleAssign}
                className="space-y-2.5 rounded-xl border border-slate-200 p-3.5 text-xs"
              >
                <p className="font-bold text-[#123B65]">
                  Assign Department / Officer
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={assignDept}
                    onChange={(e) => setAssignDept(e.target.value)}
                    placeholder="Department (e.g., District Registrar)"
                    className="rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-1.5"
                  />
                  <input
                    type="text"
                    value={assignOfficer}
                    onChange={(e) => setAssignOfficer(e.target.value)}
                    placeholder="Officer name/role (optional)"
                    className="rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="rounded-lg bg-[#123B65] px-3.5 py-1.5 font-semibold text-white hover:bg-[#0c2744] disabled:opacity-50"
                >
                  Save Assignment
                </button>
              </form>

              {/* Status Update + Confirmation Dialog */}
              <form
                onSubmit={handleStatusSubmit}
                className="space-y-2.5 rounded-xl border border-slate-200 p-3.5 text-xs"
              >
                <p className="font-bold text-[#123B65]">Update Status</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 font-medium"
                  >
                    {GRIEVANCE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <select
                    value={remarkVisibility}
                    onChange={(e) => setRemarkVisibility(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 font-medium"
                  >
                    <option value="public">User-Visible Update</option>
                    <option value="internal">Internal Admin Only</option>
                  </select>
                </div>

                <textarea
                  rows={2}
                  required
                  value={statusRemark}
                  onChange={(e) => setStatusRemark(e.target.value)}
                  placeholder="Update remarks or rejection reason (required)..."
                  className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2"
                />

                {["Resolved", "Rejected", "Closed"].includes(newStatus) && (
                  <textarea
                    rows={2}
                    value={resolutionRemark}
                    onChange={(e) => setResolutionRemark(e.target.value)}
                    placeholder="Official resolution / rejection summary shown to citizen..."
                    className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2"
                  />
                )}

                {confirmCriticalStatus ? (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-950">
                    <p className="font-semibold">
                      Confirm marking this grievance as &ldquo;{newStatus}&rdquo;?
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={executeStatusUpdate}
                        className="rounded-lg bg-[#0F9D91] px-3 py-1 font-semibold text-white"
                      >
                        Confirm Update
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCriticalStatus(false)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="rounded-lg bg-[#0F9D91] px-3.5 py-1.5 font-semibold text-white hover:bg-[#0b7d73] disabled:opacity-50"
                  >
                    Update Grievance Status
                  </button>
                )}
              </form>

              {/* Standalone Remark */}
              <form
                onSubmit={handleAddRemark}
                className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <p className="font-bold text-[#123B65]">Add Remark</p>
                  <select
                    value={standaloneVisibility}
                    onChange={(e) => setStandaloneVisibility(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-[#F5F7FA] px-2 py-1 text-[11px]"
                  >
                    <option value="internal">Internal</option>
                    <option value="public">Public</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={standaloneRemark}
                    onChange={(e) => setStandaloneRemark(e.target.value)}
                    placeholder="Add note to audit timeline..."
                    className="flex-1 rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-1.5"
                  />
                  <button
                    type="submit"
                    disabled={actionBusy || !standaloneRemark.trim()}
                    className="rounded-lg bg-[#123B65] px-3 py-1.5 font-semibold text-white disabled:opacity-50"
                  >
                    Post
                  </button>
                </div>
              </form>

              {/* Full History */}
              <div>
                <p className="mb-3 text-xs font-bold text-[#123B65]">
                  Full Audit History
                </p>
                <GrievanceTimeline history={selectedDetail.history} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
