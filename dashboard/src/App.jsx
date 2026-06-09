import { useEffect, useState } from "react";
import { Users, UserCheck, UserX, ShieldAlert, X } from "lucide-react";

import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import BottomTabs from "./components/BottomTabs";
import StatCard from "./components/StatCard";
import LiveCamera from "./components/LiveCamera";
import RecentScans from "./components/RecentScans";
import AttendanceTable from "./components/AttendanceTable";
import { INITIAL_SCANS, STATS, makeScan } from "./data/mock";

export default function App() {
  const [active, setActive] = useState("dashboard");
  const [drawer, setDrawer] = useState(false);
  const [scans, setScans] = useState(INITIAL_SCANS);
  const [stats, setStats] = useState(STATS);

  // Mô phỏng nhận diện realtime: định kỳ thêm một lượt quét mới.
  useEffect(() => {
    const t = setInterval(() => {
      const known = Math.random() > 0.18;
      const s = makeScan(known);
      setScans((prev) => [s, ...prev].slice(0, 14));
      setStats((p) => ({
        ...p,
        present: known ? Math.min(p.expected, p.present + 1) : p.present,
        absent: known ? Math.max(0, p.absent - 1) : p.absent,
        alerts: known ? p.alerts : p.alerts + 1,
      }));
    }, 4200);
    return () => clearInterval(t);
  }, []);

  const select = (k) => { setActive(k); setDrawer(false); };
  const latest = scans[0];

  return (
    <div className="flex min-h-screen w-full bg-[#0B0F19] text-gray-200">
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
          {/* 4 thẻ thống kê nhanh */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Tổng nhân sự dự kiến" value={stats.expected} delta="Ca sáng · 06:00–14:00" icon={Users} accent="blue" />
            <StatCard label="Có mặt hôm nay" value={stats.present} delta={`${Math.round((stats.present / stats.expected) * 100)}% tổng số`} icon={UserCheck} accent="green" />
            <StatCard label="Vắng mặt" value={stats.absent} delta="Chưa điểm danh" icon={UserX} accent="cyan" />
            <StatCard label="Cảnh báo / Lạ" value={stats.alerts} delta="Khuôn mặt chưa nhận diện" icon={ShieldAlert} accent="red" />
          </section>

          {/* Bento: camera (2 cột) + lượt quét gần đây (1 cột) */}
          <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <LiveCamera latest={latest} />
            </div>
            <div className="lg:col-span-1">
              <RecentScans scans={scans} />
            </div>
          </section>

          {/* Bảng điểm danh trực tiếp */}
          <section className="mt-4">
            <AttendanceTable scans={scans} />
          </section>
        </main>
      </div>

      <BottomTabs active={active} onSelect={select} />
    </div>
  );
}
