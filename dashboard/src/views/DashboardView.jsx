import { useEffect, useState } from "react";
import { Users, UserCheck, UserX, ShieldAlert, RefreshCw } from "lucide-react";
import StatCard from "../components/StatCard";
import RecentScans from "../components/RecentScans";
import AttendanceTable from "../components/AttendanceTable";
import { fetchStats, getBackendUrl } from "../lib/api";
import { avatarDataUri } from "../lib/avatar";

export default function DashboardView() {
  const [stats, setStats] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = async () => {
    setBusy(true); setError(null);
    try {
      const data = await fetchStats();
      setStats(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (error) {
    return <div className="text-red-500 p-4 rounded-xl border border-red-500/30 bg-red-500/10">{error}</div>;
  }

  if (!stats) {
    return <div className="text-gray-400 p-4">Đang tải dữ liệu...</div>;
  }

  // Convert API logs to the format expected by UI components
  const mappedLogs = stats.recent_logs.map(r => ({
    id: r.id,
    name: r.full_name,
    code: r.employee_code,
    time: new Date(r.timestamp).toLocaleTimeString("vi-VN"),
    known: r.confidence > 0.4,
    camera: r.source,
    image: r.image_url ? getBackendUrl() + r.image_url : avatarDataUri(r.full_name)
  }));

  const expected = stats.total_employees;
  const present = stats.present_today;
  const absent = stats.absent_today;
  const pct = expected > 0 ? Math.round((present / expected) * 100) : 0;

  return (
    <>
      <div className="mb-4 flex justify-between items-center">
        <h2 className="text-xl font-bold text-white">Tổng quan nhân sự</h2>
        <button onClick={load} disabled={busy} className="flex items-center gap-1.5 rounded-lg border border-gray-700 bg-white/5 px-3 py-1.5 text-sm text-gray-300 hover:bg-white/10">
          <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /> Cập nhật
        </button>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tổng nhân sự" value={expected} delta="Đã đăng ký" icon={Users} accent="blue" />
        <StatCard label="Có mặt hôm nay" value={present} delta={`${pct}% tổng số`} icon={UserCheck} accent="green" />
        <StatCard label="Vắng mặt" value={absent} delta="Chưa điểm danh" icon={UserX} accent="cyan" />
        <StatCard label="Nguồn quét" value={mappedLogs.length} delta="Lượt điểm danh mới nhất" icon={ShieldAlert} accent="purple" />
      </section>

      <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1"><RecentScans scans={mappedLogs.slice(0, 5)} /></div>
        <div className="lg:col-span-2"><AttendanceTable scans={mappedLogs} /></div>
      </section>
    </>
  );
}
