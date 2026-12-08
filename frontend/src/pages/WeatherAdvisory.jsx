import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CloudOff,
  CloudSun,
  ExternalLink,
  Loader2,
  MapPin,
} from "lucide-react";
import { fetchWeatherAdvisory } from "../services/agricultureService";

export default function WeatherAdvisory() {
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadWeather = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchWeatherAdvisory({ state, district });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [state, district]);

  useEffect(() => {
    loadWeather();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    loadWeather();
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
          <CloudSun className="w-6 h-6 text-[#0F9D91]" />
          Seasonal Farming &amp; Weather Advisory
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Check live weather provider availability by state/district or review seasonal crop safety precautions.
        </p>
      </div>

      {/* Manual Location Input (Never collects GPS silently) */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            State (Optional)
          </label>
          <input
            type="text"
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="e.g. Telangana"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            District (Optional)
          </label>
          <input
            type="text"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            placeholder="e.g. Warangal"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] text-white px-4 py-2.5 text-xs font-semibold hover:bg-[#0e2e4f] disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
          <span>Check Location Advisory</span>
        </button>
      </form>

      {data ? (
        <>
          {!data.available ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
              <CloudOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p className="font-bold">
                  Live Weather Data Unavailable{data.location_label ? ` for ${data.location_label}` : ""}
                </p>
                <p>{data.message}</p>
                <a
                  href="https://mausam.imd.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#123B65] hover:underline"
                >
                  Check India Meteorological Department (IMD Mausam)
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(data.seasonal_precautions || []).map((sec) => (
              <div
                key={sec.season}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3"
              >
                <h2 className="text-base font-bold text-[#123B65]">{sec.season}</h2>
                <ul className="space-y-2 text-xs text-slate-700">
                  {(sec.precautions || []).map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F9D91] shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
