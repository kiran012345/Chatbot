import { Link } from "react-router-dom";
import { ArrowRight, Building2, FileCheck2, MapPin, Phone } from "lucide-react";
import {
  getDirectoryUiLabels,
  getLocalizedCategoryName,
  getLocalizedSocietyDescription,
} from "../config/cooperativeI18n";
import { useAppContext } from "../context/AppContext";
import VerificationBadge from "./VerificationBadge";

export default function CooperativeCard({ society }) {
  const { language } = useAppContext();
  const labels = getDirectoryUiLabels(language);
  const localizedCategory = getLocalizedCategoryName(
    society.society_type,
    language
  );
  const desc = getLocalizedSocietyDescription(society, language);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#123B65]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#123B65]">
            <Building2 className="w-3 h-3 text-[#0F9D91]" />
            {localizedCategory}
          </span>
          <VerificationBadge
            status={society.verification_status}
            isDemoRecord={society.is_demo_record}
          />
        </div>

        <div>
          <h3 className="text-base font-bold text-[#123B65] leading-snug">
            {society.society_name}
          </h3>
          {society.registration_number && society.verification_status === "Verified" ? (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-700">
              <FileCheck2 className="w-3.5 h-3.5" />
              Reg No: {society.registration_number} ({society.registration_status})
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500">
              Status: {society.registration_status || "Unverified"}
            </p>
          )}
        </div>

        <div className="flex items-start gap-1.5 text-xs text-slate-600">
          <MapPin className="w-3.5 h-3.5 text-[#0F9D91] shrink-0 mt-0.5" />
          <span>
            {society.district}, {society.state}
            {society.location ? ` — ${society.location}` : ""}
          </span>
        </div>

        {desc.text ? (
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {desc.text}
          </p>
        ) : null}

        {society.services && society.services.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {society.services.slice(0, 3).map((srv) => (
              <span
                key={srv.id || srv.service_name}
                className="rounded-lg bg-teal-50/80 border border-teal-200/70 px-2 py-0.5 text-[10px] font-semibold text-[#0F9D91]"
              >
                {srv.service_name}
              </span>
            ))}
            {society.services.length > 3 ? (
              <span className="text-[10px] font-semibold text-slate-400 self-center">
                +{society.services.length - 3} more
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="text-[11px] text-slate-500 truncate">
          {society.phone ? (
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3 h-3" />
              {society.phone}
            </span>
          ) : (
            <span>Public contact: Not listed</span>
          )}
        </div>
        <Link
          to={`/cooperatives/${society.id}`}
          className="inline-flex items-center gap-1 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] px-3 py-1.5 text-xs font-semibold text-white transition-colors shrink-0"
        >
          <span>{labels.viewDetails}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
