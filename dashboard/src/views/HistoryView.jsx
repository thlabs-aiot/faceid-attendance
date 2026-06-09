import { useEffect, useState } from "react";
import { RefreshCw, MapPin } from "lucide-react";
import { fetchLogs, isLoggedIn, getBackendUrl } from "../lib/api";
import { avatarDataUri } from "../lib/avatar";

export default function HistoryView({ goSettings }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = async () => {
    setBusy(true); setError(null);
    try { setRows(await fetchLogs(100)); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  useEffect(() => { if (isLoggedIn()) load(); }, []);

  if (!isLoggedIn()) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center text-amber-200">
        Cần đăng nhập để xem lịch sử.
        <div><button onClick={goSettings} className="mt-3 rounded-xl bg-amber-500 px-4 py-2 font-semibold text-black">Tới Cài đặt</button></div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Lịch sử điểm danh</h2>
        <button onClick={load} disabled={busy}
          className="flex items-center gap-1.5 rounded-lg border border-gray-700 bg-white/5 px-3 py-1.5 text-sm text-gray-300">
          <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /> Tải lại
        </button>
      </div>

      {error && <div className="rounded-xl border border-[#FF3B30]/30 bg-[#FF3B30]/10 px-4 py-3 text-sm text-[#FF3B30]">{error}</div>}

      <div className="overflow-hidden rounded-2xl border border-gray-800 bg-white/5">
        {rows.length === 0 && !busy && (
          <p className="p-6 text-center text-sm text-gray-500">Chưa có lượt điểm danh nào.</p>
        )}
        {rows.map((r) => (
          <div key={r.id} className="flex items-center gap-3 border-b border-gray-800/60 px-4 py-3 last:border-0">
            <img src={r.image_url ? getBackendUrl() + r.image_url : avatarDataUri(r.full_name)}
              alt="" className="h-12 w-12 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-100">{r.full_name}</p>
              <p className="text-[11px] text-gray-500">{r.employee_code}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm text-gray-200">{new Date(r.timestamp).toLocaleString("vi-VN")}</p>
              <p className="flex items-center justify-end gap-1 text-[11px] text-gray-500">
                <MapPin className="h-3 w-3" /> {r.location || "—"}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
