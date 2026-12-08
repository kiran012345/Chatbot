import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, Loader2, Sprout } from "lucide-react";
import CropAdvisoryCard from "../components/CropAdvisoryCard";
import { useAppContext } from "../context/AppContext";
import {
  fetchSupportedCrops,
  generateCropAdvisory,
  listCropAdvisories,
} from "../services/agricultureService";

export default function CropAdvisory() {
  const { language } = useAppContext();

  const [meta, setMeta] = useState({ crops: [], seasons: [], soil_types: [] });
  const [form, setForm] = useState({
    crop_name: "Rice",
    state: "",
    district: "",
    soil_type: "Alluvial",
    irrigation_availability: "Moderate / Seasonal",
    season: "Kharif",
    concern: "",
  });

  const [advisory, setAdvisory] = useState(null);
  const [curatedList, setCuratedList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetchSupportedCrops(), listCropAdvisories()])
      .then(([m, list]) => {
        setMeta(m || { crops: [], seasons: [], soil_types: [] });
        setCuratedList(list?.items || []);
        if (list?.items?.length) {
          setAdvisory(list.items[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await generateCropAdvisory({
        ...form,
        language: language === "auto" ? "en" : language,
      });
      setAdvisory(res);
    } catch (err) {
      setError(err?.message || "Failed to generate crop advisory.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/agriculture"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:underline mb-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Agricultural Assistance
        </Link>
        <h1 className="text-xl sm:text-2xl font-bold text-[#123B65] flex items-center gap-2">
          <Sprout className="w-6 h-6 text-[#0F9D91]" />
          Crop Cultivation &amp; Stage-Wise Advisory
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Select crop, soil, season, and location to inspect growing stages, irrigation, nutrient care, and RAG references.
        </p>
      </div>

      {/* Advisory Parameter Form */}
      <form
        onSubmit={handleGenerate}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Crop Name *</label>
            <input
              list="supported-crops-list"
              required
              value={form.crop_name}
              onChange={(e) => setForm((f) => ({ ...f, crop_name: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <datalist id="supported-crops-list">
              {(meta.crops || []).map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Season</label>
            <select
              value={form.season}
              onChange={(e) => setForm((f) => ({ ...f, season: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {(meta.seasons?.length ? meta.seasons : ["Kharif", "Rabi", "Zaid"]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Soil Type</label>
            <select
              value={form.soil_type}
              onChange={(e) => setForm((f) => ({ ...f, soil_type: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {(meta.soil_types?.length ? meta.soil_types : ["Alluvial", "Black Cotton (Regur)", "Red Loamy", "Unknown / Not Tested"]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Irrigation Availability</label>
            <select
              value={form.irrigation_availability}
              onChange={(e) => setForm((f) => ({ ...f, irrigation_availability: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="Assured / Drip or Canal">Assured / Drip or Canal</option>
              <option value="Moderate / Seasonal">Moderate / Seasonal</option>
              <option value="Rainfed Only">Rainfed Only</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">State (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Telangana"
              value={form.state}
              onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">District (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Warangal"
              value={form.district}
              onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">Main Farming Concern (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Sowing window, dry spell irrigation, leaf yellowing"
              value={form.concern}
              onChange={(e) => setForm((f) => ({ ...f, concern: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sprout className="w-4 h-4" />}
          <span>{loading ? "Generating Advisory..." : "Get Crop Advisory"}</span>
        </button>
      </form>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-2 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <CropAdvisoryCard advisory={advisory} />

      {/* Quick Curated Reference Selector */}
      {curatedList.length > 0 ? (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#123B65]">
            Browse All Seeded Official Crop Reference Sheets
          </h3>
          <div className="flex flex-wrap gap-2">
            {curatedList.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setForm((f) => ({ ...f, crop_name: item.crop_name, season: item.season }));
                  setAdvisory(item);
                }}
                className="rounded-xl bg-[#F5F7FA] hover:bg-slate-200/70 border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#123B65]"
              >
                {item.crop_name} ({item.season})
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
