import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  BotMessageSquare,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  History,
  Landmark,
  Mic,
  Scale,
  ShieldCheck,
  Sparkles,
  Sprout,
  Wallet,
} from "lucide-react";
import AnnouncementCard from "../components/AnnouncementCard";
import ChatInput from "../components/ChatInput";
import QuickAccessCard from "../components/QuickAccessCard";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { fetchAgricultureHistory } from "../services/agricultureService";
import { fetchAnalyticsOverview } from "../services/analyticsService";
import { fetchPublishedAnnouncements } from "../services/announcementService";
import { listCooperatives } from "../services/cooperativeService";
import { fetchDocuments } from "../services/documentService";
import { listMyGrievances } from "../services/grievanceService";
import { fetchNotifications } from "../services/notificationService";
import { fetchSchemes } from "../services/schemeService";

const SUGGESTED_QUESTIONS = [
  "How can I register a cooperative society?",
  "What government schemes are available for farmers?",
  "Explain PMFBY benefits.",
  "How do I file a grievance?",
];

const QUICK_ACCESS_MODULES = [
  {
    title: "Cooperative Governance",
    description:
      "Review cooperative society acts, model bye-laws, board duties, and state vs Multi-State compliance.",
    icon: Scale,
    to: "/laws",
    accent: "navy",
  },
  {
    title: "Government Schemes",
    description:
      "Explore verified central and state agricultural subsidies, PMFBY insurance, KCC, and grants.",
    icon: Landmark,
    to: "/schemes",
    accent: "teal",
  },
  {
    title: "Agricultural Assistance",
    description:
      "Access crop advisory, disease & IPM pest guides, Soil Health Card analysis, and agri AI chat.",
    icon: Sprout,
    to: "/agriculture",
    accent: "navy",
  },
  {
    title: "Cooperative Directory",
    description:
      "Discover cooperative societies, search by location & services, and check verification records.",
    icon: Building2,
    to: "/cooperatives",
    accent: "teal",
  },
  {
    title: "Financial Literacy",
    description:
      "Learn savings, interest calculations, cooperative banking basics, loan safety, and fraud prevention.",
    icon: Wallet,
    to: "/finance",
    accent: "navy",
  },
  {
    title: "Grievance Support",
    description:
      "Register cooperative complaints, attach supporting PDFs/images, and track live resolution updates.",
    icon: ClipboardList,
    to: "/grievances",
    accent: "teal",
  },
];

export default function OverviewPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();

  const [promptInput, setPromptInput] = useState("");
  const [liveAnnouncements, setLiveAnnouncements] = useState([]);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [recentAgriQueries, setRecentAgriQueries] = useState([]);
  const [metrics, setMetrics] = useState({
    loading: true,
    totalGrievances: 0,
    resolvedGrievances: 0,
    pendingGrievances: 0,
    kbDocuments: 0,
    schemesCount: 0,
    societiesCount: 0,
  });

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const next = {
        loading: false,
        totalGrievances: 0,
        resolvedGrievances: 0,
        pendingGrievances: 0,
        kbDocuments: 0,
        schemesCount: 0,
        societiesCount: 0,
      };

      const tasks = [
        fetchPublishedAnnouncements({ page: 1, pageSize: 4 })
          .then((d) => {
            if (active) setLiveAnnouncements(d.items || []);
          })
          .catch(() => {
            if (active) setLiveAnnouncements([]);
          }),
        fetchDocuments()
          .then((d) => {
            next.kbDocuments = d?.stats?.total_documents ?? d?.documents?.length ?? 0;
          })
          .catch(() => {}),
        fetchSchemes()
          .then((d) => {
            next.schemesCount = d?.total ?? d?.schemes?.length ?? 0;
          })
          .catch(() => {}),
        listCooperatives({ page: 1, pageSize: 1 })
          .then((d) => {
            next.societiesCount = d?.total ?? 0;
          })
          .catch(() => {}),
      ];

      if (isAuthenticated) {
        if (isAdmin) {
          tasks.push(
            fetchAnalyticsOverview()
              .then((ov) => {
                next.totalGrievances = ov.total_grievances ?? 0;
                next.resolvedGrievances = ov.resolved_grievances ?? 0;
                next.pendingGrievances = ov.pending_grievances ?? 0;
              })
              .catch(() => {})
          );
        } else {
          tasks.push(
            listMyGrievances({ page: 1, pageSize: 1 })
              .then((gr) => {
                const st = gr?.stats;
                if (st) {
                  next.totalGrievances = st.total ?? 0;
                  next.resolvedGrievances = st.resolved ?? 0;
                  next.pendingGrievances =
                    (st.submitted ?? 0) +
                    (st.under_review ?? 0) +
                    (st.assigned ?? 0) +
                    (st.in_progress ?? 0);
                }
              })
              .catch(() => {})
          );
        }

        tasks.push(
          fetchNotifications({ page: 1, pageSize: 4 })
            .then((n) => {
              if (active) setRecentNotifications(n.items || []);
            })
            .catch(() => {
              if (active) setRecentNotifications([]);
            }),
          fetchAgricultureHistory({ page: 1, pageSize: 4 })
            .then((h) => {
              if (active) setRecentAgriQueries(h.items || []);
            })
            .catch(() => {
              if (active) setRecentAgriQueries([]);
            })
        );
      } else {
        setRecentNotifications([]);
        setRecentAgriQueries([]);
      }

      await Promise.all(tasks);
      if (active) setMetrics(next);
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isAdmin]);

  const openAssistantWithPrompt = (promptText) => {
    navigate("/assistant", {
      state: { initialPrompt: promptText },
    });
  };

  const statCards = isAuthenticated
    ? [
        {
          title: isAdmin ? "Total Platform Grievances" : "My Total Grievances",
          value: metrics.loading ? "—" : metrics.totalGrievances,
          icon: ClipboardList,
          subtitle: isAdmin ? "Verified SQLite grievance count" : "Submitted by your account",
          accent: "navy",
        },
        {
          title: isAdmin ? "Resolved Grievances" : "My Resolved Grievances",
          value: metrics.loading ? "—" : metrics.resolvedGrievances,
          icon: CheckCircle2,
          subtitle: "Confirmed resolved status only",
          accent: "teal",
        },
        {
          title: isAdmin ? "Pending Grievances" : "My Pending Grievances",
          value: metrics.loading ? "—" : metrics.pendingGrievances,
          icon: Clock,
          subtitle: "Submitted, Under Review, Assigned & In Progress",
          accent: "navy",
        },
        {
          title: "Knowledge Base Documents",
          value: metrics.loading ? "—" : metrics.kbDocuments,
          icon: Database,
          subtitle: `${metrics.schemesCount} verified schemes • ${metrics.societiesCount} directory records`,
          accent: "teal",
        },
      ]
    : [
        {
          title: "Knowledge Base Documents",
          value: metrics.loading ? "—" : metrics.kbDocuments,
          icon: Database,
          subtitle: "Indexed PDFs powering RAG citations",
          accent: "navy",
        },
        {
          title: "Verified Govt Schemes",
          value: metrics.loading ? "—" : metrics.schemesCount,
          icon: Landmark,
          subtitle: "Stored in official scheme catalog",
          accent: "teal",
        },
        {
          title: "Directory Societies Listed",
          value: metrics.loading ? "—" : metrics.societiesCount,
          icon: Building2,
          subtitle: "Sign in to file & track grievances",
          accent: "navy",
        },
        {
          title: "Supported Languages",
          value: 6,
          icon: BookOpenCheck,
          subtitle: "EN, TE, HI, TA, KN, ML",
          accent: "teal",
        },
      ];

  return (
    <div className="space-y-8">
      {/* Welcome & Prominent AI Assistant Hero Card */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#123B65] via-[#154575] to-[#0F9D91] p-6 text-white shadow-md sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-teal-100 backdrop-blur-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Cooperative Connect AI • SIH 26088</span>
            </div>

            <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome to Cooperative Connect
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-100/90 sm:text-base">
              Your digital gateway to cooperative governance, agricultural
              assistance, grievance redressal, and verified government services.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/voice"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-semibold text-white transition"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Voice Assistant</span>
            </Link>
            <Link
              to="/agriculture"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#123B65] hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold transition"
            >
              <Sprout className="w-3.5 h-3.5 text-[#0F9D91]" />
              <span>Agricultural Assistance</span>
            </Link>
          </div>
        </div>

        {/* AI Assistant Quick Card */}
        <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F9D91] text-white shadow-xs">
                <BotMessageSquare className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">
                  How can we help you today?
                </h3>
                <p className="mt-0.5 text-xs text-slate-100/85 sm:text-sm">
                  Get multilingual RAG-grounded guidance on cooperative laws,
                  government schemes, and rural services.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-teal-100">
              <Sparkles className="h-3 w-3" />
              Gemini AI + RAG
            </span>
          </div>

          <div className="mt-4">
            <ChatInput
              value={promptInput}
              onChange={setPromptInput}
              onSubmit={openAssistantWithPrompt}
              variant="hero"
            />
          </div>

          {/* Suggested Questions */}
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-teal-100/90">
              Suggested Questions
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => openAssistantWithPrompt(question)}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-left text-xs font-medium text-white transition hover:border-white/40 hover:bg-white/20"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Live Database Statistics Cards */}
      <section aria-labelledby="stats-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="stats-heading"
              className="text-lg font-bold text-[#123B65]"
            >
              Live Platform Overview
            </h2>
            <p className="text-xs text-slate-500">
              Real-time metrics read directly from the SQLite database (no simulated values)
            </p>
          </div>
          {!isAuthenticated ? (
            <Link
              to="/login"
              className="rounded-full bg-[#123B65]/10 px-3 py-1 text-[11px] font-semibold text-[#123B65] hover:bg-[#123B65]/20"
            >
              Sign in for personal grievance stats
            </Link>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* Quick Access Modules */}
      <section aria-labelledby="modules-heading">
        <div className="mb-4">
          <h2
            id="modules-heading"
            className="text-lg font-bold text-[#123B65]"
          >
            Quick Access Modules
          </h2>
          <p className="text-xs text-slate-500">
            Navigate directly to cooperative legal, agricultural, directory, financial, and grievance services
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_ACCESS_MODULES.map((module) => (
            <QuickAccessCard key={module.title} {...module} />
          ))}
        </div>
      </section>

      {/* User Recent Notifications & Recent AI Activity (Authenticated) */}
      {isAuthenticated ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-[#123B65] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0F9D91]" />
                Recent Notifications
              </h2>
              <Link
                to="/notifications"
                className="text-xs font-semibold text-[#0F9D91] hover:underline"
              >
                View All &rarr;
              </Link>
            </div>
            {recentNotifications.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No notifications received yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentNotifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl bg-[#F5F7FA] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#123B65]">{n.title}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(n.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-600 line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-[#123B65] flex items-center gap-2">
                <History className="w-4 h-4 text-[#0F9D91]" />
                Recent AI Agricultural Activity
              </h2>
              <Link
                to="/agriculture/chat"
                className="text-xs font-semibold text-[#0F9D91] hover:underline"
              >
                Ask Agri AI &rarr;
              </Link>
            </div>
            {recentAgriQueries.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No personal agricultural AI queries saved yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentAgriQueries.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl bg-[#F5F7FA] p-3 text-xs space-y-1"
                  >
                    <p className="font-bold text-[#123B65]">{q.query}</p>
                    <p className="text-slate-600 line-clamp-2">
                      {q.response_summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* Live Official Announcements Section */}
      <section
        aria-labelledby="updates-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2
              id="updates-heading"
              className="text-lg font-bold text-[#123B65]"
            >
              Official Announcements
            </h2>
            <p className="text-xs text-slate-500">
              Live published governance &amp; scheme updates from administrators
            </p>
          </div>
          <Link
            to="/announcements"
            className="inline-flex items-center gap-1 rounded-full bg-[#0F9D91]/10 px-3 py-1 text-[11px] font-semibold text-[#0F9D91] hover:bg-[#0F9D91]/20"
          >
            <span>View Announcements</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {liveAnnouncements.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-[#F5F7FA] p-6 text-center text-xs text-slate-500">
            No official announcements have been published yet. Administrators can create and publish announcements from the Admin Announcements portal.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {liveAnnouncements.map((item) => (
              <AnnouncementCard
                key={item.id}
                category={item.category}
                title={item.title}
                description={item.description}
                publishedAt={item.published_at || item.created_at}
                priority={item.priority}
                targetAudience={item.target_audience}
                officialSourceUrl={item.official_source_url}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
