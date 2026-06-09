import { useEffect, useState } from "react";
import { Users, UserCheck, UserX, ShieldAlert } from "lucide-react";
import StatCard from "../components/StatCard";
import LiveCamera from "../components/LiveCamera";
import RecentScans from "../components/RecentScans";
import AttendanceTable from "../components/AttendanceTable";
import { INITIAL_SCANS, STATS, makeScan } from "../data/mock";

// Lưu ý: màn hình tổng quan này hiện dùng DỮ LIỆU MẪU (mô phỏng) để minh hoạ giao diện.
// Số liệu thật sẽ được nối từ backend ở bước sau.
export default function DashboardView() {
  const [scans, setScans] = useState(INITIAL_SCANS);
  const [stats, setStats] = useState(STATS);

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

  const latest = scans[0];

  return (
    <>
      <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-300/80">
        ⓘ Màn hình tổng quan đang hiển thị <b>dữ liệu mẫu</b>. Dùng tab <b>Điểm danh</b> để nhận diện thật.
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tổng nhân sự dự kiến" value={stats.expected} delta="Ca sáng · 06:00–14:00" icon={Users} accent="blue" />
        <StatCard label="Có mặt hôm nay" value={stats.present} delta={`${Math.round((stats.present / stats.expected) * 100)}% tổng số`} icon={UserCheck} accent="green" />
        <StatCard label="Vắng mặt" value={stats.absent} delta="Chưa điểm danh" icon={UserX} accent="cyan" />
        <StatCard label="Cảnh báo / Lạ" value={stats.alerts} delta="Khuôn mặt chưa nhận diện" icon={ShieldAlert} accent="red" />
      </section>

      <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><LiveCamera latest={latest} /></div>
        <div className="lg:col-span-1"><RecentScans scans={scans} /></div>
      </section>

      <section className="mt-4"><AttendanceTable scans={scans} /></section>
    </>
  );
}
