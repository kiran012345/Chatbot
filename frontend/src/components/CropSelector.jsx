import { Sprout } from "lucide-react";

const DEFAULT_CROPS = [
  "Rice",
  "Wheat",
  "Cotton",
  "Maize",
  "Groundnut",
  "Chilli",
  "Tomato",
  "Sugarcane",
];

export default function CropSelector({
  crops = DEFAULT_CROPS,
  selectedCrop = "",
  onSelect,
  includeAllOption = true,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#123B65] mr-1">
        <Sprout className="w-4 h-4 text-[#0F9D91]" />
        Crop:
      </span>
      {includeAllOption ? (
        <button
          type="button"
          onClick={() => onSelect("")}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
            selectedCrop === ""
              ? "bg-[#123B65] text-white border-[#123B65]"
              : "bg-white text-slate-600 border-slate-200 hover:border-[#0F9D91]"
          }`}
        >
          All Crops
        </button>
      ) : null}
      {crops.map((crop) => {
        const active = selectedCrop === crop;
        return (
          <button
            key={crop}
            type="button"
            onClick={() => onSelect(crop)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
              active
                ? "bg-[#0F9D91] text-white border-[#0F9D91]"
                : "bg-white text-slate-600 border-slate-200 hover:border-[#0F9D91]"
            }`}
          >
            {crop}
          </button>
        );
      })}
    </div>
  );
}
