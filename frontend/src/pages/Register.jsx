import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { VOICE_SUPPORTED_LANGUAGES } from "../config/languages";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";

const USER_TYPES = ["Citizen", "Cooperative Member", "Farmer"];

function checkPasswordRules(pw) {
  return {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  };
}

export default function Register() {
  const navigate = useNavigate();
  const { isAuthenticated, register } = useAuth();
  const { setLanguage } = useAppContext();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    mobile_number: "",
    password: "",
    confirm_password: "",
    state: "",
    district: "",
    preferred_language: "en",
    user_type: "Citizen",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const update = (field, val) => setForm((prev) => ({ ...prev, [field]: val }));
  const rules = checkPasswordRules(form.password);
  const allRulesPassed = Object.values(rules).every(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!allRulesPassed) {
      setError("Please satisfy all password strength requirements.");
      return;
    }
    if (form.password !== form.confirm_password) {
      setError("Password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await register({
        ...form,
        mobile_number: form.mobile_number.trim() || null,
      });
      if (createdUser?.preferred_language) {
        setLanguage(createdUser.preferred_language);
      }
      navigate("/", { replace: true });
    } catch (err) {
      setError(err?.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create Your Account"
      subtitle="Join as a Citizen, Cooperative Member, or Farmer. No Aadhaar or bank details required."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.full_name}
              onChange={(e) => update("full_name", e.target.value)}
              placeholder="e.g. Ramesh Rao"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mobile Number (Optional)
            </label>
            <input
              type="tel"
              value={form.mobile_number}
              onChange={(e) => update("mobile_number", e.target.value)}
              placeholder="+91 9876543210"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              State *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.state}
              onChange={(e) => update("state", e.target.value)}
              placeholder="e.g. Telangana"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              District *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.district}
              onChange={(e) => update("district", e.target.value)}
              placeholder="e.g. Warangal"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Stakeholder Type *
            </label>
            <select
              value={form.user_type}
              onChange={(e) => update("user_type", e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            >
              {USER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Language *
            </label>
            <select
              value={form.preferred_language}
              onChange={(e) => update("preferred_language", e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            >
              {VOICE_SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password *
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                placeholder="Create a strong password"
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
            <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
              {[
                ["8+ characters", rules.length],
                ["Uppercase letter", rules.upper],
                ["Lowercase letter", rules.lower],
                ["Number & symbol", rules.digit && rules.special],
              ].map(([label, ok]) => (
                <span
                  key={label}
                  className={`inline-flex items-center gap-1 ${
                    ok ? "text-emerald-700 font-medium" : "text-slate-400"
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm Password *
            </label>
            <input
              type={showPassword ? "text" : "password"}
              required
              value={form.confirm_password}
              onChange={(e) => update("confirm_password", e.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Creating Account...</span>
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              <span>Create Account</span>
            </>
          )}
        </button>

        <p className="text-center text-xs text-slate-600 pt-1">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-[#0F9D91] hover:underline">
            Sign in here
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
