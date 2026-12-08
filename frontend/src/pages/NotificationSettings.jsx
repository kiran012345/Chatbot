import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Loader2,
  Mail,
} from "lucide-react";
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
} from "../services/notificationService";

export default function NotificationSettings() {
  const [prefs, setPrefs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetchNotificationPreferences()
      .then((data) => {
        if (active) setPrefs(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.response?.data?.detail ||
              "Unable to load notification preferences."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!prefs || saving) return;
    setSaving(true);
    setError("");
    setSavedNotice("");
    try {
      const updated = await updateNotificationPreferences({
        grievance_updates: prefs.grievance_updates,
        scheme_alerts: prefs.scheme_alerts,
        announcements: prefs.announcements,
        legal_updates: prefs.legal_updates,
        platform_updates: prefs.platform_updates,
        email_enabled: prefs.email_enabled,
        verified_email: prefs.verified_email || null,
      });
      setPrefs(updated);
      setSavedNotice("Notification preferences saved.");
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Failed to save notification preferences."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
        <span>Loading preferences...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/notifications"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B65] hover:text-[#0F9D91]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Notification Center</span>
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F9D91]/10 text-[#0F9D91]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#123B65]">
              Notification Preferences
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Control which alerts appear in your in-app Notification Center and
              optional email settings.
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

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {prefs && (
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h3 className="text-sm font-bold text-[#123B65]">
            In-App Notification Categories
          </h3>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5">
              <div>
                <p className="font-semibold text-[#123B65]">
                  Grievance Updates (Essential)
                </p>
                <p className="text-[11px] text-slate-500">
                  Essential grievance submission and status alerts stay enabled in-app.
                </p>
              </div>
              <input
                type="checkbox"
                checked={true}
                disabled
                className="h-4 w-4 accent-[#0F9D91]"
              />
            </label>

            {[
              {
                key: "scheme_alerts",
                title: "Government Scheme Alerts",
                desc: "Verified scheme publications and portal updates.",
              },
              {
                key: "announcements",
                title: "Cooperative Governance Announcements",
                desc: "Published administrative circulars and rural advisories.",
              },
              {
                key: "legal_updates",
                title: "Legal & Knowledge Base Updates",
                desc: "Alerts when new official legal PDFs are indexed in RAG.",
              },
              {
                key: "platform_updates",
                title: "Important Platform Notifications",
                desc: "General Cooperative Connect service notices.",
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5"
              >
                <div>
                  <p className="font-semibold text-[#123B65]">{item.title}</p>
                  <p className="text-[11px] text-slate-500">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0F9D91]"
                />
              </label>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#0F9D91]" />
              <h3 className="text-sm font-bold text-[#123B65]">
                Optional Email Notifications
              </h3>
            </div>

            {!prefs.smtp_configured && (
              <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                SMTP email delivery is currently unconfigured on the server.
                In-app notifications continue working normally; email delivery will
                remain inactive until SMTP environment variables and a verified
                email address are configured.
              </p>
            )}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                type="email"
                value={prefs.verified_email || ""}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, verified_email: e.target.value }))
                }
                placeholder="Email address (requires verification before sending)"
                className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs"
              />
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(prefs.email_enabled)}
                  disabled={!prefs.smtp_configured || !prefs.email_verified}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, email_enabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0F9D91]"
                />
                <span>
                  Enable Email Delivery{" "}
                  {!prefs.email_verified ? "(Verified email required)" : ""}
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#123B65] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0c2744] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
