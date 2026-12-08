const FILTER_TABS = ["All", "Unread", "Grievances", "Schemes", "Announcements"];

export default function NotificationFilters({ activeFilter, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTER_TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onChange(tab)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            activeFilter === tab
              ? "bg-[#123B65] text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:border-[#0F9D91] hover:text-[#123B65]"
          }`}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
