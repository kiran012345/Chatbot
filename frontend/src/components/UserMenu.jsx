import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Building2,
  ChevronDown,
  ClipboardList,
  LogIn,
  LogOut,
  Settings,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ROLE_LABELS = {
  citizen: "Member",
  admin: "Administrator",
  super_admin: "Super Admin",
};

export default function UserMenu() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, logout, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  if (loading) {
    return (
      <div className="h-9 w-24 rounded-xl bg-slate-100 animate-pulse" />
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#123B65] hover:bg-slate-50 transition"
        >
          <LogIn className="h-3.5 w-3.5 text-[#0F9D91]" />
          <span>Sign In</span>
        </Link>
        <Link
          to="/register"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0e2e4f] transition"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Register</span>
        </Link>
      </div>
    );
  }

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-[#F5F7FA]"
        aria-expanded={open}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#123B65] text-white">
          <User className="h-3.5 w-3.5" />
        </span>
        <span className="hidden max-w-[130px] truncate font-semibold text-[#123B65] sm:inline">
          {user.full_name}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <div className="border-b border-slate-100 px-2.5 py-2">
            <p className="truncate text-xs font-bold text-[#123B65]">
              {user.full_name}
            </p>
            <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            <span className="mt-1 inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-[#0F9D91]">
              {ROLE_LABELS[user.role] || user.user_type}
            </span>
          </div>

          <div className="mt-1.5 space-y-1">
            <Link
              to="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
            >
              <User className="h-3.5 w-3.5 text-[#0F9D91]" />
              <span>My Profile</span>
            </Link>
            <Link
              to="/grievances"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
            >
              <ClipboardList className="h-3.5 w-3.5 text-[#0F9D91]" />
              <span>My Grievances</span>
            </Link>
            <Link
              to="/notifications/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
            >
              <Settings className="h-3.5 w-3.5 text-slate-500" />
              <span>Notification Settings</span>
            </Link>

            {isAdmin && (
              <div className="my-1 border-t border-slate-100 pt-1 space-y-1">
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Administration
                </p>
                <Link
                  to="/admin/grievances"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#123B65]" />
                  <span>Admin Grievances</span>
                </Link>
                <Link
                  to="/admin/announcements"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#123B65]" />
                  <span>Admin Announcements</span>
                </Link>
                <Link
                  to="/admin/analytics"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-[#0F9D91]" />
                  <span>Analytics &amp; Reports</span>
                </Link>
                <Link
                  to="/admin/cooperatives"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#123B65]" />
                  <span>Manage Cooperatives</span>
                </Link>
                <Link
                  to="/admin/users"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
                >
                  <Users className="h-3.5 w-3.5 text-[#123B65]" />
                  <span>User Management</span>
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-2.5 py-2 mt-1 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
