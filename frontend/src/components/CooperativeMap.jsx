import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, MapPin } from "lucide-react";
import VerificationBadge from "./VerificationBadge";

const INDIA_BOUNDS = {
  minLat: 6.5,
  maxLat: 37.5,
  minLon: 68.0,
  maxLon: 97.5,
};

function projectToPercent(lat, lon) {
  const x =
    ((lon - INDIA_BOUNDS.minLon) /
      (INDIA_BOUNDS.maxLon - INDIA_BOUNDS.minLon)) *
    100;
  const y =
    ((INDIA_BOUNDS.maxLat - lat) /
      (INDIA_BOUNDS.maxLat - INDIA_BOUNDS.minLat)) *
    100;
  return {
    left: Math.min(94, Math.max(6, x)),
    top: Math.min(92, Math.max(8, y)),
  };
}

export default function CooperativeMap({ societies = [] }) {
  const withCoords = societies.filter(
    (s) =>
      typeof s.latitude === "number" &&
      typeof s.longitude === "number" &&
      !Number.isNaN(s.latitude) &&
      !Number.isNaN(s.longitude)
  );
  const withoutCoords = societies.filter(
    (s) =>
      typeof s.latitude !== "number" ||
      typeof s.longitude !== "number" ||
      Number.isNaN(s.latitude) ||
      Number.isNaN(s.longitude)
  );

  const [selected, setSelected] = useState(withCoords[0] || null);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Coordinate Scatter Grid */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#123B65]">
              <Compass className="w-4 h-4 text-[#0F9D91]" />
              <span>Geographic Location View ({withCoords.length} pinned)</span>
            </div>
            <span className="text-[11px] text-slate-500">
              Only societies with stored coordinates appear as markers
            </span>
          </div>

          {withCoords.length === 0 ? (
            <div className="h-80 rounded-xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-sm text-slate-500 text-center px-6">
              None of the currently listed societies include geographic coordinates. Available addresses are displayed alongside.
            </div>
          ) : (
            <div className="relative h-80 sm:h-96 rounded-2xl bg-gradient-to-br from-[#EEF4FA] via-[#F5F9FC] to-[#E6F4F1] border border-slate-200 overflow-hidden">
              {/* Coordinate reference grid lines */}
              <div className="absolute inset-0 opacity-30 pointer-events-none grid grid-cols-4 grid-rows-4">
                {Array.from({ length: 16 }).map((_, idx) => (
                  <div key={idx} className="border border-slate-300/60" />
                ))}
              </div>
              <span className="absolute top-2 left-3 text-[10px] font-mono text-slate-500">
                India Coordinate Frame (6.5°N–37.5°N, 68°E–97.5°E)
              </span>

              {withCoords.map((soc) => {
                const pos = projectToPercent(soc.latitude, soc.longitude);
                const isSelected = selected?.id === soc.id;
                return (
                  <button
                    key={soc.id}
                    type="button"
                    onClick={() => setSelected(soc)}
                    style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
                    title={`${soc.society_name} (${soc.district}, ${soc.state})`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center focus:outline-none ${
                      isSelected ? "z-20 scale-110" : "z-10 hover:z-20"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full shadow-md border-2 border-white transition-colors ${
                        soc.verification_status === "Verified"
                          ? "bg-[#0F9D91] text-white"
                          : "bg-[#123B65] text-white"
                      } ${isSelected ? "ring-4 ring-[#0F9D91]/30" : ""}`}
                    >
                      <MapPin className="w-4 h-4" />
                    </span>
                    <span className="mt-1 rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#123B65] shadow-xs border border-slate-200 max-w-[140px] truncate">
                      {soc.district}, {soc.state}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Marker Selection Card & Fallback Address List */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
            <h3 className="text-sm font-bold text-[#123B65] mb-3">
              Selected Location Marker
            </h3>
            {selected ? (
              <div className="space-y-3">
                <VerificationBadge
                  status={selected.verification_status}
                  isDemoRecord={selected.is_demo_record}
                />
                <div>
                  <p className="text-sm font-bold text-[#123B65]">
                    {selected.society_name}
                  </p>
                  <p className="text-xs font-medium text-[#0F9D91] mt-0.5">
                    {selected.society_type}
                  </p>
                </div>
                <p className="text-xs text-slate-600">
                  {selected.address || `${selected.district}, ${selected.state}`}
                </p>
                <p className="text-[11px] font-mono text-slate-500">
                  Coords: {selected.latitude?.toFixed(4)}, {selected.longitude?.toFixed(4)}
                </p>
                <Link
                  to={`/cooperatives/${selected.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] px-3.5 py-2 text-xs font-semibold text-white transition"
                >
                  <span>View Society Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Select any map pin to inspect society details.
              </p>
            )}
          </div>

          {withoutCoords.length > 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                Societies Without Map Coordinates ({withoutCoords.length})
              </h4>
              <p className="text-[11px] text-slate-500 mb-3">
                Displayed by recorded address only (no fabricated pins):
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {withoutCoords.map((s) => (
                  <Link
                    key={s.id}
                    to={`/cooperatives/${s.id}`}
                    className="block rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 p-2.5 text-xs"
                  >
                    <p className="font-semibold text-[#123B65]">{s.society_name}</p>
                    <p className="text-[11px] text-slate-500">
                      {s.address || `${s.district}, ${s.state}`}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
