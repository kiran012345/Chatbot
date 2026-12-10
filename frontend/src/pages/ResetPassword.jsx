import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { resetPasswordWithToken } from "../services/authService";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get("token") || "";

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPasswordWithToken({
        token: token.trim(),
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccessMsg(res.message || "Password reset successfully.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err?.message || "Invalid or expired reset token.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Your Password"
      subtitle="Enter your single-use reset token and choose a strong new password."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {successMsg ? (
          <div className="space-y-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3.5 text-xs text-emerald-900">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p className="font-semibold">{successMsg}</p>
            </div>
            <Link
              to="/login"
              className="inline-block font-bold text-[#123B65] hover:underline"
            >
              Proceed to Sign In &rarr;
            </Link>
          </div>
        ) : null}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Reset Token *
          </label>
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste single-use reset token"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-xs focus:border-[#0F9D91] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            New Password *
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 chars, upper, lower, number, symbol"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 pr-10 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Confirm New Password *
          </label>
          <input
            type={showPassword ? "text" : "password"}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Resetting...</span>
            </>
          ) : (
            <>
              <KeyRound className="w-4 h-4" />
              <span>Reset Password</span>
            </>
          )}
        </button>

        <p className="text-center text-xs text-slate-600 pt-1">
          <Link to="/login" className="font-semibold text-[#0F9D91] hover:underline">
            Return to Sign In
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
