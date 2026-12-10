import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  Calendar,
  CheckCircle2,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { VOICE_SUPPORTED_LANGUAGES } from "../config/languages";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
} from "../services/notificationService";
import { changeMyPassword, updateMyProfile } from "../services/userService";

const PUBLIC_USER_TYPES = ["Citizen", "Cooperative Member", "Farmer"];

export default function MyProfile() {
  const { user, setUser, isAdmin } = useAuth();
  const { setLanguage } = useAppContext();

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || "",
    mobile_number: user?.mobile_number || "",
    state: user?.state || "",
    district: user?.district || "",
    preferred_language: user?.preferred_language || "en",
    user_type: PUBLIC_USER_TYPES.includes(user?.user_type)
      ? user.user_type
      : "Citizen",
  });

  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [notifPrefs, setNotifPrefs] = useState({
    in_app_enabled: true,
    email_enabled: false,
    grievance_alerts: true,
    scheme_alerts: true,
    announcement_alerts: true,
    preferred_language: user?.preferred_language || "en",
  });
  const [notifLoaded, setNotifLoaded] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState("");

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || "",
        mobile_number: user.mobile_number || "",
        state: user.state || "",
        district: user.district || "",
        preferred_language: user.preferred_language || "en",
        user_type: PUBLIC_USER_TYPES.includes(user.user_type)
          ? user.user_type
          : "Citizen",
      });
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    fetchNotificationPreferences()
      .then((prefs) => {
        if (active) {
          setNotifPrefs(prefs);
          setNotifLoaded(true);
        }
      })
      .catch(() => {
        if (active) setNotifLoaded(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    setSavingProfile(true);
    try {
      const payload = {
        full_name: profileForm.full_name,
        mobile_number: profileForm.mobile_number.trim() || null,
        state: profileForm.state,
        district: profileForm.district,
        preferred_language: profileForm.preferred_language,
      };
      if (!isAdmin) {
        payload.user_type = profileForm.user_type;
      }
      const updated = await updateMyProfile(payload);
      setUser(updated);
      setLanguage(updated.preferred_language);
      setProfileMsg("Profile information updated successfully.");
    } catch (err) {
      setProfileErr(err?.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg("");
    setPwErr("");
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwErr("New password and confirmation do not match.");
      return;
    }
    setSavingPw(true);
    try {
      const res = await changeMyPassword(pwForm);
      setPwMsg(res.message || "Password updated successfully.");
      setPwForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      setPwErr(err?.message || "Failed to change password.");
    } finally {
      setSavingPw(false);
    }
  };

  const handleSaveNotifPrefs = async (e) => {
    e.preventDefault();
    setPrefsMsg("");
    setSavingPrefs(true);
    try {
      const updated = await updateNotificationPreferences({
        in_app_enabled: notifPrefs.in_app_enabled,
        email_enabled: notifPrefs.email_enabled,
        grievance_alerts: notifPrefs.grievance_alerts,
        scheme_alerts: notifPrefs.scheme_alerts,
        announcement_alerts: notifPrefs.announcement_alerts,
        preferred_language: profileForm.preferred_language,
      });
      setNotifPrefs(updated);
      setPrefsMsg("Notification preferences saved.");
    } finally {
      setSavingPrefs(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      {/* Account Summary Header */}
      <section className="bg-gradient-to-r from-[#123B65] to-[#0F4C75] text-white rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
            <User className="w-7 h-7 text-[#0F9D91]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">{user.full_name}</h1>
            <p className="text-xs text-slate-200 mt-0.5">{user.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F9D91]" />
                {user.user_type} ({user.role})
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5">
                <Calendar className="w-3.5 h-3.5" />
                Joined {new Date(user.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Edit Profile Form */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <h2 className="text-base font-bold text-[#123B65] mb-1">
            Personal &amp; Cooperative Profile
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Update your contact location, stakeholder category, and preferred portal language.
          </p>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileErr ? (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{profileErr}</span>
              </div>
            ) : null}
            {profileMsg ? (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{profileMsg}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.full_name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, full_name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Email Address (Read-only)
                </label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={profileForm.mobile_number}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, mobile_number: e.target.value }))
                  }
                  placeholder="Optional"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Preferred Language
                </label>
                <select
                  value={profileForm.preferred_language}
                  onChange={(e) =>
                    setProfileForm((p) => ({
                      ...p,
                      preferred_language: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
                >
                  {VOICE_SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  State
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.state}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, state: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  District
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.district}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, district: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
                />
              </div>

              {!isAdmin ? (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Stakeholder Type
                  </label>
                  <select
                    value={profileForm.user_type}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, user_type: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
                  >
                    {PUBLIC_USER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition disabled:opacity-60"
            >
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Profile Changes</span>
            </button>
          </form>
        </section>

        {/* Change Password */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-1">
            <KeyRound className="w-4 h-4 text-[#0F9D91]" />
            <h2 className="text-base font-bold text-[#123B65]">Change Password</h2>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Updating your password revokes all active refresh sessions.
          </p>

          <form onSubmit={handleChangePassword} className="space-y-3.5">
            {pwErr ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {pwErr}
              </div>
            ) : null}
            {pwMsg ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700">
                {pwMsg}
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={pwForm.current_password}
                onChange={(e) =>
                  setPwForm((p) => ({ ...p, current_password: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                value={pwForm.new_password}
                onChange={(e) =>
                  setPwForm((p) => ({ ...p, new_password: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={pwForm.confirm_password}
                onChange={(e) =>
                  setPwForm((p) => ({ ...p, confirm_password: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingPw}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F9D91] hover:bg-[#0c857b] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition disabled:opacity-60"
            >
              {savingPw ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              <span>Update Password</span>
            </button>
          </form>
        </section>
      </div>

      {/* Notification Preferences Quick Controls */}
      {notifLoaded ? (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-1">
            <Bell className="w-4 h-4 text-[#0F9D91]" />
            <h2 className="text-base font-bold text-[#123B65]">
              Notification Preferences
            </h2>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Control grievance status alerts, scheme updates, and delivery channels.
          </p>

          <form onSubmit={handleSaveNotifPrefs} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                ["in_app_enabled", "In-App Alerts"],
                ["grievance_alerts", "Grievance Updates"],
                ["scheme_alerts", "Scheme Alerts"],
                ["announcement_alerts", "Official Announcements"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(notifPrefs[key])}
                    onChange={(e) =>
                      setNotifPrefs((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-[#0F9D91] focus:ring-[#0F9D91]"
                  />
                  <span className="font-semibold text-slate-700">{label}</span>
                </label>
              ))}
            </div>

            {prefsMsg ? (
              <p className="text-xs font-medium text-emerald-700">{prefsMsg}</p>
            ) : null}

            <button
              type="submit"
              disabled={savingPrefs}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-[#123B65]"
            >
              {savingPrefs ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Notification Preferences</span>
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
