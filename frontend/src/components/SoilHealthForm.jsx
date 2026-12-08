import { useState } from "react";
import { FlaskConical, Loader2 } from "lucide-react";

const STATUS_OPTIONS = ["Unknown", "Low", "Medium", "High"];
const SOIL_TYPES = [
  "Unknown / Not Tested",
  "Alluvial",
  "Black Cotton (Regur)",
  "Red Loamy",
  "Laterite",
  "Sandy Loam",
  "Clay Loam",
];

export default function SoilHealthForm({ onAnalyze, loading = false }) {
  const [form, setForm] = useState({
    ph: "",
    nitrogen_status: "Unknown",
    phosphorus_status: "Unknown",
    potassium_status: "Unknown",
    organic_carbon_status: "Unknown",
    soil_type: "Unknown / Not Tested",
    crop_name: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onAnalyze({
      ph: form.ph.trim() ? Number(form.ph) : null,
      nitrogen_status: form.nitrogen_status,
      phosphorus_status: form.phosphorus_status,
      potassium_status: form.potassium_status,
      organic_carbon_status: form.organic_carbon_status,
      soil_type: form.soil_type,
      crop_name: form.crop_name.trim() || null,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4"
    >
      <div className="flex items-center gap-2">
        <FlaskConical className="w-5 h-5 text-[#0F9D91]" />
        <div>
          <h2 className="text-base font-bold text-[#123B65]">
            Enter Soil Health Card Parameters (Optional Lab Values)
          </h2>
          <p className="text-xs text-slate-500">
            Provides educational interpretation only; exact dosages require an official soil laboratory card.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-slate-600 mb-1">
            Soil pH (0–14)
          </label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="14"
            placeholder="e.g. 6.8"
            value={form.ph}
            onChange={(e) => setForm((f) => ({ ...f, ph: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0F9D91] focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 mb-1">
            Soil Type
          </label>
          <select
            value={form.soil_type}
            onChange={(e) => setForm((f) => ({ ...f, soil_type: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            {SOIL_TYPES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-600 mb-1">
            Target Crop (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Rice, Cotton, Groundnut"
            value={form.crop_name}
            onChange={(e) => setForm((f) => ({ ...f, crop_name: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        {[
          ["nitrogen_status", "Nitrogen (N) Status"],
          ["phosphorus_status", "Phosphorus (P) Status"],
          ["potassium_status", "Potassium (K) Status"],
          ["organic_carbon_status", "Organic Carbon (OC)"],
        ].map(([field, label]) => (
          <div key={field}>
            <label className="block font-semibold text-slate-600 mb-1">{label}</label>
            <select
              value={form[field]}
              onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />}
        <span>{loading ? "Analyzing..." : "Interpret Soil Parameters"}</span>
      </button>
    </form>
  );
}
