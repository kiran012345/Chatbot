import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAppContext } from "../context/AppContext";
import { useBackendHealth } from "../hooks/useBackendHealth";

export default function MainLayout() {
  const healthState = useBackendHealth();
  const { sidebarCollapsed } = useAppContext();

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900">
      <Sidebar />

      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        <Topbar healthState={healthState} />

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet context={{ healthState }} />
          </div>
        </main>
      </div>
    </div>
  );
}
