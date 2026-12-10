import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Building2,
  ClipboardList,
  ExternalLink,
  FileText,
  Globe,
  Info,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Scale,
  Users,
} from "lucide-react";
import SocietyServices from "../components/SocietyServices";
import VerificationBadge from "../components/VerificationBadge";
import {
  getLocalizedCategoryName,
  getLocalizedSocietyDescription,
} from "../config/cooperativeI18n";
import { useAppContext } from "../context/AppContext";
import {
  fetchCooperativeDetails,
  getCooperativeDocumentUrl,
} from "../services/cooperativeService";
import { getDocumentViewUrl } from "../services/documentService";

export default function CooperativeDetails() {
  const { societyId } = useParams();
  const { language } = useAppContext();

  const [society, setSociety] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchCooperativeDetails(societyId)
      .then((data) => {
        if (active) setSociety(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Society record not found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [societyId]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 flex items-center justify-center gap-3 text-sm text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin text-[#0F9D91]" />
        <span>Loading cooperative society details...</span>
      </div>
    );
  }

  if (error || !society) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 space-y-3 text-center">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="text-lg font-bold text-[#123B65]">
          {error || "Cooperative Society Not Found"}
        </h2>
        <Link
          to="/cooperatives"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] text-white px-4 py-2 text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Directory
        </Link>
      </div>
    );
  }

  const localizedCat = getLocalizedCategoryName(society.society_type, language);
  const desc = getLocalizedSocietyDescription(society, language);
  const membership = society.membership_info || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/cooperatives"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Cooperative Directory
        </Link>

        <Link
          to="/grievances/register"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] px-4 py-2 text-xs font-semibold text-white transition"
        >
          <ClipboardList className="w-3.5 h-3.5" />
          Submit Society Grievance
        </Link>
      </div>

      {/* Header Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#123B65]/8 px-3 py-1 text-xs font-semibold text-[#123B65]">
            <Building2 className="w-3.5 h-3.5 text-[#0F9D91]" />
            {localizedCat}
          </span>
          <VerificationBadge
            status={society.verification_status}
            isDemoRecord={society.is_demo_record}
          />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-[#123B65]">
            {society.society_name}
          </h1>
          <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#0F9D91]" />
            <span>
              {society.district}, {society.state}
              {society.address ? ` • ${society.address}` : ""}
            </span>
          </p>
        </div>

        {society.verification_status !== "Verified" ? (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              This entry is currently marked <strong>{society.verification_status}</strong>. Do not treat unverified or demonstration entries as government-certified registration records.
            </span>
          </div>
        ) : null}

        {desc.text ? (
          <div className="pt-1">
            <p className="text-sm text-slate-700 leading-relaxed">{desc.text}</p>
            {language !== "en" && language !== "auto" && !desc.isTranslated ? (
              <p className="mt-1 text-[11px] text-slate-400">
                Original language description shown (translated text not yet available for this entry).
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Basic & Contact Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
          <h2 className="text-base font-bold text-[#123B65]">
            Basic &amp; Registration Information
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-slate-500">Registration Number</dt>
              <dd className="font-semibold text-slate-800 mt-0.5 font-mono">
                {society.registration_number || "Not Verified / Not Listed"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Registration Status</dt>
              <dd className="font-semibold text-slate-800 mt-0.5">
                {society.registration_status}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Registration Date</dt>
              <dd className="font-semibold text-slate-800 mt-0.5">
                {society.registration_date || "Not Available"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Last Verified Date</dt>
              <dd className="font-semibold text-slate-800 mt-0.5">
                {society.last_verified_date || "Not Verified"}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Official Source</dt>
              <dd className="font-medium text-slate-700 mt-0.5">
                {society.official_source || "Not Specified"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
          <h2 className="text-base font-bold text-[#123B65]">
            Public Contact &amp; Location
          </h2>
          <div className="space-y-2.5 text-xs text-slate-700">
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#0F9D91]" />
              <span>Official Phone: {society.phone || "Not publicly listed"}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0F9D91]" />
              <span>Official Email: {society.email || "Not publicly listed"}</span>
            </p>
            <p className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#0F9D91]" />
              {society.website ? (
                <a
                  href={society.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#123B65] font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <span>{society.website}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span>Official Website: Not listed</span>
              )}
            </p>
            <p className="flex items-start gap-2 pt-1">
              <MapPin className="w-4 h-4 text-[#0F9D91] shrink-0 mt-0.5" />
              <span>
                {society.address || `${society.district}, ${society.state}`}
                {society.latitude != null && society.longitude != null
                  ? ` (Coords: ${society.latitude.toFixed(4)}, ${society.longitude.toFixed(4)})`
                  : ""}
              </span>
            </p>
          </div>
        </section>
      </div>

      {/* Services */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
        <h2 className="text-base font-bold text-[#123B65]">
          Recorded Society Services
        </h2>
        <SocietyServices services={society.services} />
      </section>

      {/* Membership Information */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#123B65] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0F9D91]" />
            <span>Membership Information &amp; Guidance</span>
          </h2>
          <Link
            to="/cooperatives/membership-guidance"
            className="text-xs font-semibold text-[#0F9D91] hover:underline"
          >
            Open Interactive Membership Guide &rarr;
          </Link>
        </div>

        <p className="text-[11px] text-slate-500">
          Membership requirements vary by State Cooperative Act and registered society bye-laws.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-[#F5F7FA] p-4 space-y-1">
            <p className="font-bold text-[#123B65]">Eligibility</p>
            <p className="text-slate-600">
              {membership.eligibility ||
                "Verify directly with the society's registered bye-laws and local Registrar."}
            </p>
          </div>
          <div className="rounded-xl bg-[#F5F7FA] p-4 space-y-1">
            <p className="font-bold text-[#123B65]">Application Process</p>
            <p className="text-slate-600">
              {membership.application_process ||
                "Submit prescribed admission application to the society Managing Committee / Registrar."}
            </p>
          </div>
          <div className="rounded-xl bg-[#F5F7FA] p-4 space-y-1">
            <p className="font-bold text-[#123B65]">Required Documents</p>
            {Array.isArray(membership.required_documents) &&
            membership.required_documents.length > 0 ? (
              <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                {membership.required_documents.map((doc, idx) => (
                  <li key={idx}>{doc}</li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-600">Confirm document list with society office.</p>
            )}
          </div>
          <div className="rounded-xl bg-[#F5F7FA] p-4 space-y-1">
            <p className="font-bold text-[#123B65]">
              Fees, Rights &amp; Responsibilities
            </p>
            <p className="text-slate-600">
              <strong>Fees:</strong>{" "}
              {membership.membership_fees || "Governed by bye-laws (not listed)"}
            </p>
            <p className="text-slate-600 mt-1">
              {membership.rights_and_responsibilities ||
                "Democratic AGM voting rights and timely obligation compliance per Act & bye-laws."}
            </p>
          </div>
        </div>
      </section>

      {/* Supporting Documents + Related Legal & Schemes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#123B65] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#0F9D91]" />
            Supporting Public Documents
          </h3>
          {!society.documents || society.documents.length === 0 ? (
            <p className="text-xs text-slate-500">
              No public supporting documents uploaded for this record.
            </p>
          ) : (
            <div className="space-y-2">
              {society.documents.map((d) => (
                <a
                  key={d.id}
                  href={getCooperativeDocumentUrl(society.id, d.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-[#123B65] hover:border-[#0F9D91]"
                >
                  <span className="truncate">{d.document_name}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#0F9D91]" />
                </a>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#123B65] flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#0F9D91]" />
            Related Legal Guidance
          </h3>
          <div className="space-y-2">
            {(society.related_legal_topics || []).map((t) => (
              <Link
                key={t.topic_id}
                to="/laws"
                className="block rounded-xl bg-[#F5F7FA] hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-[#123B65]"
              >
                {t.title}
              </Link>
            ))}
            {(society.rag_excerpts || []).map((ex, i) => (
              <a
                key={i}
                href={getDocumentViewUrl(ex.document_id, ex.page)}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl border border-slate-200 px-3 py-2 text-[11px] text-slate-600 hover:border-[#0F9D91]"
              >
                <strong>
                  {ex.document_name} (p. {ex.page}):
                </strong>{" "}
                {ex.text}...
              </a>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#123B65] flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[#0F9D91]" />
            Related Government Schemes
          </h3>
          <div className="space-y-2">
            {(society.related_schemes || []).map((sch) => (
              <Link
                key={sch.scheme_id}
                to={`/schemes/${sch.scheme_id}`}
                className="block rounded-xl bg-[#F5F7FA] hover:bg-slate-100 px-3 py-2 text-xs"
              >
                <p className="font-semibold text-[#123B65]">{sch.name}</p>
                <p className="text-[11px] text-[#0F9D91]">{sch.category}</p>
              </Link>
            ))}
            <Link
              to="/cooperatives/registration-guide"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:underline pt-1"
            >
              <BookOpen className="w-3.5 h-3.5" />
              How to Register a Cooperative Society &rarr;
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
