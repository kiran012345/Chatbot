import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Bot,
  FileBarChart2,
  FileSpreadsheet,
  Landmark,
  Lock,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  checkAdminAuthStatus,
  loginAdmin,
  logoutAdmin,
} from "../../services/grievanceService";

const ANALYTICS_TABS = [
  { to: "/admin/analytics", label: "Overview", icon: BarChart3, end: true },
  {
    to: "/admin/analytics/grievances",
    label: "Grievance Analytics",
    icon: FileBarChart2,
  },
  {
    to: "/admin/analytics/schemes",
    label: "Scheme Analytics",
    icon: Landmark,
  },
  {
    to: "/admin/analytics/chatbot",
    label: "Chatbot & Voice",
    icon: Bot,
  },
  {
    to: "/admin/reports",
    label: "Reports & Export",
    icon: FileSpreadsheet,
  },
];

export default function AdminAnalyticsShell({
  title,
  subtitle,
  children,
  onAuthReady,
}) {
  const { isAdmin, user: authUser, logout } = useAuth();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const verifyAuth = async () => {
    setChecking(true);
    if (isAdmin && authUser) {
      setAuthenticated(true);
      setAdminUser(authUser.full_name || authUser.email || "admin");
      setChecking(false);
      if (onAuthReady) onAuthReady(true);
      return;
    }
    try {
      const status = await checkAdminAuthStatus();
      const ok = Boolean(status.authenticated_as_admin);
      setAuthenticated(ok);
      setAdminUser(status.subject || "admin");
      if (ok && onAuthReady) {
        onAuthReady(true);
      }
    } catch {
      setAuthenticated(false);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    verifyAuth();
  }, [isAdmin, authUser]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setSubmitting(true);
    try {
      const res = await loginAdmin({ username, password });
      setAuthenticated(true);
      setAdminUser(res.username || username);
      setPassword("");
      if (onAuthReady) onAuthReady(true);
    } catch (err) {
      setLoginError(err?.message || "Invalid admin credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    if (isAdmin) {
      await logout();
    }
    setAuthenticated(false);
    setAdminUser("");
  };

  if (checking) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Verifying administrator access...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto mt-8 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-[#123B65] text-white flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#123B65]">
              Administrator Analytics Access
            </h2>
            <p className="text-xs text-slate-500">
              Sign in with authorized admin credentials to inspect governance metrics and reports.
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Admin Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
            />
          </div>

          {loginError ? (
            <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {loginError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In to Analytics"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Admin session pill */}
      <div className="bg-gradient-to-r from-[#123B65] to-[#0F4C75] text-white rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-white/10 px-2.5 py-1 rounded-full mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F9D91]" />
            <span>Admin Governance Intelligence</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle ? (
            <p className="text-xs sm:text-sm text-slate-200 mt-1">{subtitle}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          <span className="text-xs bg-white/10 px-3 py-1.5 rounded-lg font-medium">
            Signed in as {adminUser}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Sub-navigation across Analytics & Reports */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm">
        {ANALYTICS_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                isActive
                  ? "bg-[#123B65] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#123B65]"
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>

      {children}
    </div>
  );
}
