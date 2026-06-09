import {
  LayoutDashboard, History, Settings, ScanFace, UserPlus,
} from "lucide-react";
import { getRole } from "../lib/api";
import { isNative } from "../lib/capture";

export function getNavItems() {
  const role = getRole();
  const native = isNative();
  
  const base = [
    { key: "attendance", label: "Điểm danh", icon: ScanFace },
    { key: "history", label: "Lịch sử", icon: History },
  ];
  
  // Nếu là admin và đang chạy trên Web (không phải Native App)
  if (role === "admin" && !native) {
    base.unshift({ key: "dashboard", label: "Tổng quan", icon: LayoutDashboard });
    base.splice(2, 0, { key: "enroll", label: "Đăng ký", icon: UserPlus });
  }

  base.push({ key: "settings", label: "Cài đặt", icon: Settings });
  return base;
}

export default function Sidebar({ active, onSelect }) {
  const items = getNavItems();
  
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="mb-6 flex items-center gap-3 px-2">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#0057FF] to-[#00F0FF] shadow-[0_0_18px_rgba(0,240,255,0.5)]">
          <ScanFace className="h-6 w-6 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold leading-tight text-white">FaceID</p>
          <p className="text-[11px] leading-tight text-cyan-300/70">Control Center</p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {items.map(({ key, label, icon: Icon }) => {
          const on = active === key;
          return (
            <button
              key={key}
              onClick={() => onSelect(key)}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition
                ${on
                  ? "bg-[#00F0FF]/10 text-[#00F0FF] shadow-[inset_0_0_0_1px_rgba(0,240,255,0.35)]"
                  : "text-gray-400 hover:bg-white/5 hover:text-gray-100"}`}
            >
              <Icon className={`h-5 w-5 ${on ? "drop-shadow-[0_0_6px_rgba(0,240,255,0.8)]" : ""}`} />
              {label}
              {on && <span className="ml-auto h-2 w-2 rounded-full bg-[#00F0FF] animate-pulse-glow" />}
            </button>
          );
        })}
      </nav>

      <div className="rounded-xl border border-gray-800 bg-white/5 p-3 text-xs text-gray-400">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-blink" />
          Hệ thống đang hoạt động
        </div>
        <p className="mt-1 text-[11px] text-gray-500">Edge node · {getRole().toUpperCase()}</p>
      </div>
    </div>
  );
}
