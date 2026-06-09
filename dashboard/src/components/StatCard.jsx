export default function StatCard({ label, value, delta, icon: Icon, accent = "cyan" }) {
  const accents = {
    cyan: { text: "text-[#00F0FF]", glow: "shadow-[0_0_24px_-6px_rgba(0,240,255,0.55)]", ring: "ring-[#00F0FF]/30", bar: "from-[#0057FF] to-[#00F0FF]" },
    blue: { text: "text-[#4D8DFF]", glow: "shadow-[0_0_24px_-6px_rgba(0,87,255,0.55)]", ring: "ring-[#0057FF]/30", bar: "from-[#0057FF] to-[#4D8DFF]" },
    green: { text: "text-emerald-400", glow: "shadow-[0_0_24px_-6px_rgba(16,185,129,0.5)]", ring: "ring-emerald-400/30", bar: "from-emerald-500 to-emerald-300" },
    red: { text: "text-[#FF3B30]", glow: "shadow-[0_0_24px_-6px_rgba(255,59,48,0.55)]", ring: "ring-[#FF3B30]/30", bar: "from-[#FF3B30] to-[#FF7A6B]" },
  };
  const a = accents[accent];
  return (
    <div className={`group relative overflow-hidden rounded-2xl border border-gray-800 bg-white/5 p-4 backdrop-blur-md ring-1 ring-inset ${a.ring} ${a.glow}`}>
      <div className={`absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-to-br ${a.bar} opacity-10 blur-2xl`} />
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-gray-400">{label}</p>
        {Icon && (
          <div className={`grid h-9 w-9 place-items-center rounded-lg bg-white/5 ${a.text}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      <p className={`mt-3 text-3xl font-bold tabular-nums ${a.text}`}>{value}</p>
      {delta && <p className="mt-1 text-xs text-gray-500">{delta}</p>}
      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/5">
        <div className={`h-full bg-gradient-to-r ${a.bar}`} style={{ width: typeof value === "number" ? "70%" : "55%" }} />
      </div>
    </div>
  );
}
