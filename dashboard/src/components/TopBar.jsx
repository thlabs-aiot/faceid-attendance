import { Menu, Bell, Search } from "lucide-react";
import { useEffect, useState } from "react";

export default function TopBar({ onMenu }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-gray-800 bg-[#0B0F19]/80 px-4 py-3 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenu}
          className="grid h-10 w-10 place-items-center rounded-xl border border-gray-800 bg-white/5 text-gray-300 lg:hidden"
          aria-label="Menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-base font-bold text-white sm:text-lg">
            Điểm danh nhận diện khuôn mặt
          </h1>
          <p className="hidden text-xs text-gray-500 sm:block">
            {now.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-2 rounded-xl border border-gray-800 bg-white/5 px-3 py-2 md:flex">
          <Search className="h-4 w-4 text-gray-500" />
          <input
            placeholder="Tìm nhân viên..."
            className="w-40 bg-transparent text-sm text-gray-200 placeholder:text-gray-600 focus:outline-none"
          />
        </div>
        <div className="rounded-xl border border-gray-800 bg-white/5 px-3 py-2 font-mono text-sm text-[#00F0FF] tabular-nums">
          {now.toLocaleTimeString("vi-VN")}
        </div>
        <button className="relative grid h-10 w-10 place-items-center rounded-xl border border-gray-800 bg-white/5 text-gray-300">
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FF3B30]" />
        </button>
      </div>
    </header>
  );
}
