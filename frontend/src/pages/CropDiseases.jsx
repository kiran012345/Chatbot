import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Info, Loader2, Search, ShieldAlert } from "lucide-react";
import CropSelector from "../components/CropSelector";
import DiseaseInformationCard from "../components/DiseaseInformationCard";
import { listCropDiseases } from "../services/agricultureService";

export default function CropDiseases() {
  const [selectedCrop, setSelectedCrop] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDiseases = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listCropDiseases({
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
    loadDiseases();
  }, [loadDiseases]);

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
          <ShieldAlert className="w-6 h-6 text-[#0F9D91]" />
          Crop Disease Reference Directory
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Search verified crop disease symptoms, prevention methods, and official ICAR / university references.
        </p>
      </div>

      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          Educational disease reference only — online text lookup is not a confirmed field diagnosis. Consult your District Krishi Vigyan Kendra (KVK) or Agricultural Officer before applying crop protection inputs.
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by crop or disease name (e.g. Blast, Rust, Wilt, Tikka, Blight, Red Rot)..."
            className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] pl-10 pr-4 py-2.5 text-sm focus:border-[#0F9D91] focus:bg-white focus:outline-none"
          />
        </div>

        <CropSelector selectedCrop={selectedCrop} onSelect={setSelectedCrop} />
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F9D91]" />
          <span>Loading verified crop disease records...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
          No crop disease reference records matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <DiseaseInformationCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
