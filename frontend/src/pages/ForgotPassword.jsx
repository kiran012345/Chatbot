import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { requestPasswordReset } from "../services/authService";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email);
      setResult(res);
    } catch (err) {
      setError(err?.message || "Unable to submit password reset request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Request a cryptographically signed single-use reset token using your registered email."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {result ? (
          <div className="space-y-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3.5 text-xs text-emerald-900">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p className="font-medium">{result.message}</p>
            </div>
            {result.delivery_mode === "development_only" && result.dev_reset_token ? (
              <div className="rounded-lg bg-white border border-emerald-200 p-3 space-y-1.5">
                <p className="font-bold text-[#123B65]">
                  Development-Only Reset Mechanism (SMTP not configured)
                </p>
                <p className="text-slate-600">
                  Single-use token generated for local testing only:
                </p>
                <code className="block break-all rounded bg-slate-100 px-2 py-1 text-[11px] font-mono text-slate-800">
                  {result.dev_reset_token}
                </code>
                <Link
                  to={`/reset-password?token=${encodeURIComponent(result.dev_reset_token)}`}
                  className="inline-block mt-1 font-semibold text-[#0F9D91] hover:underline"
                >
                  Continue to Reset Password &rarr;
                </Link>
              </div>
            ) : null}
          </div>
        ) : null}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Registered Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#0F9D91] focus:outline-none"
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
              <span>Processing...</span>
            </>
          ) : (
            <>
              <KeyRound className="w-4 h-4" />
              <span>Send Reset Instructions</span>
            </>
          )}
        </button>

        <div className="flex items-center justify-between text-xs pt-2">
          <Link to="/login" className="font-semibold text-[#123B65] hover:underline">
            Back to Sign In
          </Link>
          <Link to="/reset-password" className="font-semibold text-[#0F9D91] hover:underline">
            Already have a reset token?
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
