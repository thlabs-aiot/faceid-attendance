import { avatarDataUri } from "../lib/avatar";

export default function RecentScans({ scans }) {
  const last5 = scans.slice(0, 5);
  return (
    <div className="flex h-full flex-col rounded-2xl border border-gray-800 bg-white/5 p-4 backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Lượt quét gần đây</h3>
        <span className="rounded-full bg-[#00F0FF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#00F0FF]">
          REALTIME
        </span>
      </div>

      {/* Mobile/tablet: cuộn ngang · Desktop: xếp dọc */}
      <div className="flex gap-3 overflow-x-auto pb-1 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto">
        {last5.map((s) => (
          <div
            key={s.id}
            className="animate-slide-in flex min-w-[150px] items-center gap-3 rounded-xl border border-gray-800 bg-black/30 p-2.5 lg:min-w-0"
          >
            <div className="relative shrink-0">
              <img src={avatarDataUri(s.name)} alt="" className="h-11 w-11 rounded-lg" />
              <span
                className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#0B0F19] ${
                  s.known ? "bg-emerald-400" : "bg-[#FF3B30]"
                }`}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-100">{s.name}</p>
              <p className="text-[11px] text-gray-500">{s.time}</p>
              <p className={`text-[11px] font-semibold ${s.known ? "text-[#00F0FF]" : "text-[#FF3B30]"}`}>
                {s.confidence}%
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
