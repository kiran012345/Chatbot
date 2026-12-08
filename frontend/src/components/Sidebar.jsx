import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Bell,
  BotMessageSquare,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  FileSpreadsheet,
  Landmark,
  LayoutDashboard,
  Megaphone,
  Mic,
  Scale,
  Settings,
  ShieldCheck,
  Sprout,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import logoUrl from "../assets/logo.svg";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";

export const SIDEBAR_NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/assistant", label: "AI Assistant", icon: BotMessageSquare },
  { to: "/voice", label: "Voice Assistant", icon: Mic },
  { to: "/knowledge-base", label: "Knowledge Base", icon: Database },
  { to: "/laws", label: "Cooperative Laws", icon: Scale },
  { to: "/cooperatives", label: "Cooperative Directory", icon: Building2 },
  { to: "/schemes", label: "Government Schemes", icon: Landmark },
  { to: "/agriculture", label: "Agricultural Assistance", icon: Sprout },
  { to: "/finance", label: "Financial Literacy", icon: Wallet },
  { to: "/grievances", label: "My Grievances", icon: ClipboardList },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/announcements", label: "Announcements", icon: Megaphone },
  { to: "/profile", label: "My Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
];

export const ADMIN_NAV_ITEMS = [
  { to: "/admin/analytics", label: "Analytics Dashboard", icon: BarChart3 },
  { to: "/admin/reports", label: "Reports & Export", icon: FileSpreadsheet },
  { to: "/admin/grievances", label: "Admin Grievances", icon: ShieldCheck },
  { to: "/admin/announcements", label: "Admin Announcements", icon: Megaphone },
  { to: "/admin/cooperatives", label: "Admin Cooperatives", icon: Building2 },
  { to: "/admin/users", label: "User Management", icon: Users },
];

export default function Sidebar() {
  const {
    sidebarOpen,
    closeSidebar,
    sidebarCollapsed,
    toggleSidebarCollapsed,
  } = useAppContext();
  const { isAdmin } = useAuth();

  return (
    <>
      {/* Mobile / tablet backdrop overlay */}
      {sidebarOpen && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-[#123B65]/40 backdrop-blur-[1px] lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white shadow-sm transition-all duration-200 ease-out lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${sidebarCollapsed ? "w-64 lg:w-20" : "w-64"}`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <NavLink
            to="/"
            onClick={closeSidebar}
            className="flex min-w-0 items-center gap-3"
          >
            <img
              src={logoUrl}
              alt="Cooperative Connect Logo"
              className="h-9 w-9 shrink-0 rounded-lg shadow-xs"
            />
            <div
              className={`min-w-0 transition-opacity duration-150 ${
                sidebarCollapsed ? "lg:hidden" : "block"
              }`}
            >
              <p className="truncate text-sm font-bold tracking-tight text-[#123B65]">
                Cooperative Connect
              </p>
              <p className="truncate text-[11px] font-medium text-[#0F9D91]">
                Governance & Legal Portal
              </p>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          aria-label="Main Sidebar Navigation"
        >
          {!sidebarCollapsed && (
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Platform Menu
            </p>
          )}

          {SIDEBAR_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={closeSidebar}
              title={sidebarCollapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  sidebarCollapsed ? "lg:justify-center lg:px-2" : ""
                } ${
                  isActive
                    ? "bg-[#123B65] text-white shadow-xs"
                    : "text-slate-600 hover:bg-[#123B65]/5 hover:text-[#123B65]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-5 w-5 shrink-0 transition-colors ${
                      isActive
                        ? "text-[#0F9D91]"
                        : "text-slate-400 group-hover:text-[#0F9D91]"
                    }`}
                  />
                  <span
                    className={`truncate ${
                      sidebarCollapsed ? "lg:hidden" : "block"
                    }`}
                  >
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}

          {isAdmin && (
            <div className="pt-4 mt-3 border-t border-slate-100">
              {!sidebarCollapsed && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Admin Governance
                </p>
              )}
              {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/admin/analytics"}
                  onClick={closeSidebar}
                  title={sidebarCollapsed ? label : undefined}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      sidebarCollapsed ? "lg:justify-center lg:px-2" : ""
                    } ${
                      isActive
                        ? "bg-[#123B65] text-white shadow-xs"
                        : "text-slate-600 hover:bg-[#123B65]/5 hover:text-[#123B65]"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-5 w-5 shrink-0 transition-colors ${
                          isActive
                            ? "text-[#0F9D91]"
                            : "text-slate-400 group-hover:text-[#0F9D91]"
                        }`}
                      />
                      <span
                        className={`truncate ${
                          sidebarCollapsed ? "lg:hidden" : "block"
                        }`}
                      >
                        {label}
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          )}
        </nav>

        {/* Desktop Collapse Toggle */}
        <div className="hidden border-t border-slate-200 p-3 lg:block">
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-[#123B65]/30 hover:text-[#123B65] ${
              sidebarCollapsed ? "justify-center px-2" : "justify-between"
            }`}
          >
            {!sidebarCollapsed && <span>Collapse Sidebar</span>}
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
