import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Loader2, Megaphone, ShieldCheck } from "lucide-react";
import AnnouncementCard from "../components/AnnouncementCard";
import { fetchPublishedAnnouncements } from "../services/announcementService";

const AUDIENCES = [
  "All",
  "All users",
  "Farmers",
  "Cooperative society members",
  "State / District",
];

export default function Announcements() {
  const [items, setItems] = useState([]);
  const [audience, setAudience] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchPublishedAnnouncements({ audience });
      setItems(data.items || []);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          "Unable to load published announcements."
      );
    } finally {
      setLoading(false);
    }
  }, [audience]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F9D91]/10 text-[#0F9D91]">
              <Megaphone className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#123B65]">
                Official Announcements
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Published cooperative governance circulars, scheme updates, and
                stakeholder notices.
              </p>
            </div>
          </div>

          <Link
            to="/admin/announcements"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#123B65] hover:border-[#0F9D91]"
          >
            <ShieldCheck className="h-4 w-4 text-[#0F9D91]" />
            <span>Admin Announcements</span>
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {AUDIENCES.map((aud) => (
            <button
              key={aud}
              type="button"
              onClick={() => setAudience(aud)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                audience === aud
                  ? "bg-[#123B65] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {aud}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
          <span>Loading published announcements...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#123B65]">
            No published announcements yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Authorized administrators can create and publish official announcements
            from the Admin Announcements portal.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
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
    </div>
  );
}
