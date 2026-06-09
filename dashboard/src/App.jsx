import { useState, useEffect } from "react";
import { X } from "lucide-react";

import Sidebar, { getNavItems } from "./components/Sidebar";
import TopBar from "./components/TopBar";
import BottomTabs from "./components/BottomTabs";
import PermissionsGate from "./components/PermissionsGate";
import DashboardView from "./views/DashboardView";
import AttendanceView from "./views/AttendanceView";
import EnrollView from "./views/EnrollView";
import HistoryView from "./views/HistoryView";
import SettingsView from "./views/SettingsView";

export default function App() {
  const [active, setActive] = useState("attendance");
  const [drawer, setDrawer] = useState(false);
  const [authTick, setAuthTick] = useState(0); // ép render lại khi đăng nhập/đăng xuất

  const select = (k) => { setActive(k); setDrawer(false); };
  const goSettings = () => select("settings");

  // Kiểm tra quyền truy cập tab
  useEffect(() => {
    const allowed = getNavItems().map(n => n.key);
    if (!allowed.includes(active)) {
      setActive("attendance");
    }
  }, [authTick, active]);

  return (
    <div className="flex min-h-screen w-full bg-[#0B0F19] text-gray-200">
      <PermissionsGate />
      {/* Sidebar cố định trên desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-gray-800 bg-[#0B0F19]/60 lg:block">
        <div className="sticky top-0 h-screen">
          <Sidebar active={active} onSelect={select} />
        </div>
      </aside>

      {/* Drawer cho mobile/tablet */}
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="absolute left-0 top-0 h-full w-72 border-r border-gray-800 bg-[#0B0F19] shadow-2xl animate-slide-in">
            <button onClick={() => setDrawer(false)} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg border border-gray-800 text-gray-400">
              <X className="h-4 w-4" />
            </button>
            <Sidebar active={active} onSelect={select} />
          </div>
        </div>
      )}

      {/* Khu vực chính */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setDrawer(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-4 lg:pb-6">
          {active === "attendance" && <AttendanceView key={authTick} goSettings={goSettings} />}
          {active === "enroll" && <EnrollView key={authTick} goSettings={goSettings} />}
          {active === "dashboard" && <DashboardView />}
          {active === "history" && <HistoryView key={authTick} goSettings={goSettings} />}
          {active === "settings" && <SettingsView onAuthChange={() => setAuthTick((t) => t + 1)} />}
        </main>
      </div>

      <BottomTabs active={active} onSelect={select} />
    </div>
  );
}
