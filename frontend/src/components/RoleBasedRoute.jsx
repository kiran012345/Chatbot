import { Link, Navigate, useLocation } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function RoleBasedRoute({
  allowedRoles = ["admin", "super_admin"],
  children,
}) {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-3 text-sm text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin text-[#0F9D91]" />
        <span>Verifying access permissions...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!allowedRoles.includes(role)) {
    return (
      <div className="max-w-lg mx-auto mt-10 bg-white rounded-2xl border border-rose-200 shadow-sm p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-[#123B65]">
          Access Restricted (HTTP 403)
        </h2>
        <p className="text-sm text-slate-600">
          Your current account role does not have permission to view this administrative page.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-[#123B65] text-white text-xs font-semibold hover:bg-[#0e2e4f]"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
