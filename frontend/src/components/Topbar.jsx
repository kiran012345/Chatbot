import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Globe,
  Menu,
  Search,
  X,
} from "lucide-react";
import { SUPPORTED_LANGUAGES, useAppContext } from "../context/AppContext";
import NotificationBell from "./NotificationBell";
import { SIDEBAR_NAV_ITEMS } from "./Sidebar";
import UserMenu from "./UserMenu";

const PAGE_TITLES = {
  "/": "Dashboard Overview",
  "/assistant": "AI Assistant",
  "/voice": "Voice Assistant",
  "/knowledge-base": "Knowledge Base",
  "/laws": "Cooperative Laws",
  "/cooperatives": "Cooperative Directory",
  "/cooperatives/search": "Search Cooperatives",
  "/cooperatives/membership-guidance": "Membership Guidance",
  "/cooperatives/registration-guide": "Society Registration Guide",
  "/schemes": "Government Schemes",
  "/agriculture": "Agricultural Assistance",
  "/agriculture/chat": "AI Agricultural Assistant",
  "/agriculture/crop-advisory": "Crop Advisory",
  "/agriculture/diseases": "Crop Disease Reference",
  "/agriculture/pests": "Pest Management (IPM)",
  "/agriculture/soil-health": "Soil Health & Fertilizers",
  "/agriculture/weather": "Seasonal & Weather Advisory",
  "/finance": "Financial Literacy",
  "/grievances": "My Grievances",
  "/notifications": "Notification Center",
  "/notifications/settings": "Notification Preferences",
  "/announcements": "Official Announcements",
  "/admin/announcements": "Admin Announcements",
  "/admin/analytics": "Analytics Overview",
  "/admin/analytics/grievances": "Grievance Analytics",
  "/admin/analytics/schemes": "Scheme Analytics",
  "/admin/analytics/chatbot": "Chatbot & Voice Analytics",
  "/admin/reports": "Reports & Exports",
  "/admin/cooperatives": "Admin Cooperative Directory",
  "/admin/users": "User & Role Management",
  "/profile": "My Profile",
  "/settings": "Settings",
};

export default function Topbar({ healthState }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { toggleSidebar, language, setLanguage, searchQuery, setSearchQuery } =
    useAppContext();

  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const searchRef = useRef(null);

  const pageTitle = pathname.startsWith("/schemes/")
    ? "Scheme Details"
    : pathname.startsWith("/cooperatives/") &&
        !PAGE_TITLES[pathname]
      ? "Cooperative Society Details"
      : pathname.startsWith("/grievances/register")
      ? "Register Grievance"
      : pathname.startsWith("/grievances/track")
        ? "Track Grievance"
        : pathname.startsWith("/grievances/")
          ? "Grievance Details"
          : pathname.startsWith("/admin/grievances")
            ? "Admin Grievance Portal"
            : PAGE_TITLES[pathname] || "Cooperative Connect";
  const isApiOnline = Boolean(healthState?.health && !healthState?.error);

  useEffect(() => {
    function handleClickOutside(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchFocused(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSearchFocused(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const searchMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];
    return SIDEBAR_NAV_ITEMS.filter((item) =>
      item.label.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    if (searchMatches.length > 0) {
      navigate(searchMatches[0].to);
      setSearchFocused(false);
      setMobileSearchOpen(false);
      return;
    }
    navigate("/assistant", { state: { initialPrompt: query } });
    setSearchFocused(false);
    setMobileSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Mobile drawer button + Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-[#123B65] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-[#123B65] sm:text-lg">
              {pageTitle}
            </h1>
            <p className="hidden truncate text-[11px] text-slate-500 sm:block">
              Multilingual Cooperative Governance & Legal Assistance
            </p>
          </div>
        </div>

        {/* Center/Right: Search + Language + Notifications + Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Toggle search bar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-[#F5F7FA] hover:text-[#123B65] md:hidden"
          >
            {mobileSearchOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </button>

          {/* Desktop Search Bar */}
          <div ref={searchRef} className="relative hidden md:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search modules or ask AI..."
                aria-label="Search modules or ask AI"
                className="w-56 rounded-xl border border-slate-200 bg-[#F5F7FA] py-2 pr-8 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0F9D91] focus:bg-white focus:outline-none lg:w-64"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </form>

            {/* Quick Search Results Popover */}
            {searchFocused && searchQuery.trim() && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Quick Navigation
                </p>
                {searchMatches.length > 0 ? (
                  searchMatches.map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => {
                        navigate(item.to);
                        setSearchFocused(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F5F7FA] hover:text-[#123B65]"
                    >
                      <item.icon className="h-4 w-4 text-[#0F9D91]" />
                      <span>Go to {item.label}</span>
                    </button>
                  ))
                ) : (
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#123B65] hover:bg-[#F5F7FA]"
                  >
                    <span className="truncate">
                      Ask AI Assistant: &ldquo;{searchQuery.trim()}&rdquo;
                    </span>
                    <span className="ml-2 shrink-0 rounded bg-[#0F9D91]/10 px-1.5 py-0.5 text-[10px] text-[#0F9D91]">
                      AI
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Language Selector */}
          <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#0F9D91]/50">
            <Globe className="h-4 w-4 shrink-0 text-[#0F9D91]" />
            <span className="sr-only">Select language</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Language selector"
              className="cursor-pointer bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </label>

          {/* Live Notification Bell */}
          <NotificationBell />

          {/* Authenticated User Menu / Sign-In Actions */}
          <UserMenu />
        </div>
      </div>

      {/* Expandable Mobile Search Row */}
      {mobileSearchOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-2.5 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modules or ask AI..."
              aria-label="Mobile search modules or ask AI"
              className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] py-2 pr-8 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0F9D91] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear mobile search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>
        </div>
      )}
    </header>
  );
}
