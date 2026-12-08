import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Bug, Info, Loader2, Search } from "lucide-react";
import CropSelector from "../components/CropSelector";
import PestInformationCard from "../components/PestInformationCard";
import { listPestGuidance } from "../services/agricultureService";

export default function PestManagement() {
  const [selectedCrop, setSelectedCrop] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPestGuidance({
        crop_name: selectedCrop || undefined,
        q: query || undefined,
        page: 1,
        page_size: 24,
      });
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, [selectedCrop, query]);

  useEffect(() => {
    loadPests();
  }, [loadPests]);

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
          <Bug className="w-6 h-6 text-[#0F9D91]" />
          Integrated Pest Management (IPM) Guide
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Prioritizing prevention, cultural practices, biological control, and pheromone/trap scouting before any intervention.
        </p>
      </div>

      <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 flex items-start gap-2.5 text-xs text-teal-900">
        <Info className="w-4 h-4 text-[#0F9D91] shrink-0 mt-0.5" />
        <span>
          IPM Priority Order: (1) Prevention &rarr; (2) Cultural practices &rarr; (3) Biological control &rarr; (4) Threshold-based IPM &rarr; (5) Qualified KVK/Agriculture Officer consultation. Chemical dosages or mixing formulas are intentionally omitted for farmer safety.
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by crop or pest (e.g. Stem Borer, Planthopper, Pink Bollworm, Armyworm, Fruit Borer)..."
            className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] pl-10 pr-4 py-2.5 text-sm focus:border-[#0F9D91] focus:bg-white focus:outline-none"
          />
        </div>

        <CropSelector selectedCrop={selectedCrop} onSelect={setSelectedCrop} />
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F9D91]" />
          <span>Loading IPM pest guidance...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
          No pest management entries matched your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((item) => (
            <PestInformationCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
