import { MapPin } from "lucide-react";
import { avatarDataUri } from "../lib/avatar";

function Confidence({ value, danger }) {
  const color = danger ? "#FF3B30" : value >= 90 ? "#00F0FF" : "#4D8DFF";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: color, boxShadow: `0 0 8px ${color}` }} />
      </div>
      <span className="font-mono text-xs tabular-nums" style={{ color }}>{value}%</span>
    </div>
  );
}

export default function AttendanceTable({ scans }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-800 bg-white/5 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-gray-800 px-4 py-3">
        <h3 className="text-sm font-semibold text-white">Điểm danh trực tiếp</h3>
        <span className="flex items-center gap-1.5 text-[11px] text-gray-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-blink" /> cập nhật liên tục
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-gray-500">
              <th className="px-4 py-2.5 font-medium">Nhân viên</th>
              <th className="px-4 py-2.5 font-medium">Giờ vào</th>
              <th className="px-4 py-2.5 font-medium">Độ tin cậy</th>
              <th className="px-4 py-2.5 font-medium">Khu vực</th>
              <th className="px-4 py-2.5 font-medium">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/70">
            {scans.map((s) => (
              <tr key={s.id} className="animate-slide-in transition hover:bg-white/[0.03]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img src={avatarDataUri(s.name)} alt="" className="h-9 w-9 rounded-lg" />
                    <div>
                      <p className="text-sm font-medium text-gray-100">{s.name}</p>
                      <p className="text-[11px] text-gray-500">{s.code}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-sm text-gray-300 tabular-nums">{s.time}</td>
                <td className="px-4 py-3"><Confidence value={s.confidence} danger={!s.known} /></td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-1 text-sm text-gray-300">
                    <MapPin className="h-3.5 w-3.5 text-gray-500" /> {s.zone}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      s.known
                        ? "bg-emerald-400/10 text-emerald-300 ring-1 ring-inset ring-emerald-400/30"
                        : "bg-[#FF3B30]/10 text-[#FF3B30] ring-1 ring-inset ring-[#FF3B30]/30"
                    }`}
                  >
                    {s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
