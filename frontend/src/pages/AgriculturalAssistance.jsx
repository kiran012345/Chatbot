import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BotMessageSquare,
  Bug,
  CloudSun,
  Droplets,
  ExternalLink,
  FlaskConical,
  History,
  Landmark,
  Leaf,
  ShieldAlert,
  Sprout,
  Wheat,
} from "lucide-react";
import { getAgricultureLabels } from "../config/agricultureI18n";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import {
  fetchAgriculturalSchemes,
  fetchAgricultureHistory,
} from "../services/agricultureService";

const MODULE_CARDS = [
  {
    title: "Crop Advisory",
    to: "/agriculture/crop-advisory",
    icon: Sprout,
    description:
      "Location-, soil-, season-, and irrigation-aware cultivation stages from land prep to harvest.",
  },
  {
    title: "Crop Disease Information",
    to: "/agriculture/diseases",
    icon: ShieldAlert,
    description:
      "Verified disease symptoms, causes, prevention, and KVK referral links across major Indian crops.",
  },
  {
    title: "Pest Management",
    to: "/agriculture/pests",
    icon: Bug,
    description:
      "Integrated Pest Management (IPM) prioritizing prevention, cultural practices, and biological control.",
  },
  {
    title: "Soil Health",
    to: "/agriculture/soil-health",
    icon: FlaskConical,
    description:
      "Soil testing guidance, Soil Health Card pH interpretation, organic matter, and composting.",
  },
  {
    title: "Irrigation Guidance",
    to: "/agriculture/crop-advisory",
    icon: Droplets,
    description:
      "Moisture-sensitive crop growth stages, drip/sprinkler conservation, and dry-spell precautions.",
  },
  {
    title: "Fertilizer Guidance",
    to: "/agriculture/soil-health",
    icon: Leaf,
    description:
      "Balanced nutrient education and Soil Health Card practices without blanket chemical guessing.",
  },
  {
    title: "Seasonal Farming",
    to: "/agriculture/weather",
    icon: CloudSun,
    description:
      "Kharif, Rabi, and Zaid field precautions plus optional live weather integration interface.",
  },
  {
    title: "Government Agricultural Schemes",
    to: "/schemes",
    icon: Landmark,
    description:
      "PM-KISAN, PMFBY Crop Insurance, AIF, Soil Health Card, and FPO support schemes.",
  },
];

export default function AgriculturalAssistance() {
  const { language } = useAppContext();
  const { isAuthenticated } = useAuth();
  const labels = getAgricultureLabels(language);

  const [schemes, setSchemes] = useState([]);
  const [recentQueries, setRecentQueries] = useState([]);

  useEffect(() => {
    fetchAgriculturalSchemes()
      .then((list) => setSchemes((list || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setRecentQueries([]);
      return;
    }
    fetchAgricultureHistory({ page: 1, pageSize: 4 })
      .then((res) => setRecentQueries(res.items || []))
      .catch(() => {});
  }, [isAuthenticated]);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="bg-gradient-to-r from-[#123B65] to-[#0F4C75] text-white rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
            <Wheat className="w-6 h-6 text-[#0F9D91]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              {labels.welcomeTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              {labels.welcomeSubtitle}
            </p>
          </div>
        </div>

        {/* Quick Access Actions */}
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/agriculture/chat"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] hover:bg-[#0c857b] px-4 py-2 text-xs font-semibold text-white transition"
          >
            <BotMessageSquare className="w-4 h-4" />
            <span>{labels.askAiBtn}</span>
          </Link>
          <Link
            to="/agriculture/crop-advisory"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#123B65] hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold transition"
          >
            <Sprout className="w-3.5 h-3.5 text-[#0F9D91]" />
            <span>{labels.cropAdvisoryBtn}</span>
          </Link>
          <Link
            to="/agriculture/diseases"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-semibold transition"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{labels.diseasesBtn}</span>
          </Link>
          <Link
            to="/schemes"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-semibold transition"
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>{labels.schemesBtn}</span>
          </Link>
          <Link
            to="/agriculture/weather"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-semibold transition"
          >
            <CloudSun className="w-3.5 h-3.5" />
            <span>{labels.farmingGuidanceBtn}</span>
          </Link>
        </div>
      </section>

      {/* 8 Agricultural Assistance Module Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {MODULE_CARDS.map(({ title, to, icon: Icon, description }) => (
          <Link
            key={title}
            to={to}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-3 hover:border-[#0F9D91] hover:shadow-md transition"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#0F9D91]/10 text-[#0F9D91] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="mt-3 text-sm font-bold text-[#123B65]">{title}</h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {description}
              </p>
            </div>
            <span className="text-xs font-semibold text-[#0F9D91]">
              Explore &rarr;
            </span>
          </Link>
        ))}
      </section>

      {/* User Recent Advisory Queries (Actual DB History Only) & Govt Schemes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#123B65] flex items-center gap-2">
              <History className="w-4 h-4 text-[#0F9D91]" />
              <span>Your Recent Agricultural Inquiries</span>
            </h2>
            <Link
              to="/agriculture/chat"
              className="text-xs font-semibold text-[#0F9D91] hover:underline"
            >
              Open AI Chat &rarr;
            </Link>
          </div>

          {!isAuthenticated ? (
            <div className="rounded-xl bg-[#F5F7FA] border border-slate-200 p-4 text-xs text-slate-600">
              <Link to="/login" className="font-bold text-[#123B65] hover:underline">
                Sign in
              </Link>{" "}
              to save and revisit your personal crop and farming AI inquiries securely.
            </div>
          ) : recentQueries.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No personal agricultural AI questions recorded yet. Start by asking a question in the Agricultural AI Assistant.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentQueries.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#F5F7FA] border border-slate-200/70 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-semibold text-[#123B65]">
                      {item.crop_name || "General Farming"}
                    </span>
                    <span>
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-800">{item.query}</p>
                  <p className="text-slate-600 line-clamp-2">
                    {item.response_summary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Highlighted Agricultural Government Schemes (from Task 6) */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#123B65] flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[#0F9D91]" />
              <span>Verified Agricultural Schemes</span>
            </h2>
            <Link
              to="/schemes"
              className="text-xs font-semibold text-[#0F9D91] hover:underline"
            >
              View All Schemes &rarr;
            </Link>
          </div>

          <div className="space-y-2.5">
            {schemes.map((sch) => (
              <div
                key={sch.scheme_id}
                className="rounded-xl border border-slate-200/80 p-3.5 flex flex-col gap-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/schemes/${sch.scheme_id}`}
                    className="text-xs font-bold text-[#123B65] hover:text-[#0F9D91] hover:underline"
                  >
                    {sch.scheme_name}
                  </Link>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                    Verified {sch.last_verified_date}
                  </span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {sch.objective}
                </p>
                {sch.official_website ? (
                  <a
                    href={sch.official_website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F9D91] hover:underline w-fit"
                  >
                    Official Portal
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
