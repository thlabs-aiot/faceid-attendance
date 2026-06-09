import { useEffect, useState } from "react";
import { RefreshCw, MapPin, X, Clock, Target, Smartphone } from "lucide-react";
import { fetchLogs, isLoggedIn, getBackendUrl } from "../lib/api";
import { avatarDataUri } from "../lib/avatar";
import { reverseGeocode } from "../lib/capture";

export default function HistoryView({ goSettings }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);
  const [modalAddress, setModalAddress] = useState(null);

  const load = async () => {
    setBusy(true); setError(null);
    try { setRows(await fetchLogs(100)); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  useEffect(() => { if (isLoggedIn()) load(); }, []);

  // Fetch địa chỉ khi bật modal
  useEffect(() => {
    if (selectedRow && selectedRow.gps_lat && selectedRow.gps_lng) {
      setModalAddress("Đang tải địa chỉ...");
      reverseGeocode(selectedRow.gps_lat, selectedRow.gps_lng).then((addr) => {
        setModalAddress(addr || "Không xác định được địa chỉ");
      });
    } else {
      setModalAddress(null);
    }
  }, [selectedRow]);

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
          <div key={r.id} onClick={() => setSelectedRow(r)} 
               className="flex items-center gap-3 border-b border-gray-800/60 px-4 py-3 last:border-0 cursor-pointer hover:bg-white/5 transition-colors">
            <img src={r.image_url ? getBackendUrl() + r.image_url : avatarDataUri(r.full_name)}
              alt="" className="h-12 w-12 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-100">{r.full_name}</p>
              <p className="text-[11px] text-gray-500">{r.employee_code}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm text-gray-200">{new Date(r.timestamp).toLocaleTimeString("vi-VN")}</p>
              <p className="flex items-center justify-end gap-1 text-[11px] text-gray-500">
                <MapPin className="h-3 w-3" /> {r.location || "—"}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Chi tiết */}
      {selectedRow && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm animate-slide-in">
          <div className="w-full max-w-sm rounded-3xl border border-gray-800 bg-[#0B0F19] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="relative aspect-[3/4] w-full shrink-0 bg-black">
              <img src={selectedRow.image_url ? getBackendUrl() + selectedRow.image_url : avatarDataUri(selectedRow.full_name)} 
                   alt="Ảnh điểm danh" className="h-full w-full object-cover" />
              <button onClick={() => setSelectedRow(null)} 
                      className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur">
                <X className="h-5 w-5" />
              </button>
              
              {/* Overlay Gradient for text readability */}
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent">
                <p className="text-xl font-bold text-white">{selectedRow.full_name}</p>
                <p className="text-sm text-gray-300">{selectedRow.employee_code}</p>
              </div>
            </div>
            
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-gray-800 bg-white/5 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] text-gray-500 mb-1"><Clock className="h-3.5 w-3.5" /> Thời gian</p>
                  <p className="font-mono text-sm text-gray-200">{new Date(selectedRow.timestamp).toLocaleString("vi-VN")}</p>
                </div>
                <div className="rounded-xl border border-gray-800 bg-white/5 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] text-gray-500 mb-1"><Target className="h-3.5 w-3.5" /> Độ tin cậy</p>
                  <p className="font-mono text-sm text-[#00F0FF]">{(selectedRow.confidence * 100).toFixed(1)}%</p>
                </div>
              </div>

              <div className="rounded-xl border border-gray-800 bg-white/5 p-3">
                 <p className="flex items-center gap-1.5 text-[11px] text-gray-500 mb-1"><MapPin className="h-3.5 w-3.5" /> Vị trí</p>
                 <p className="text-sm text-gray-200 mb-1">{selectedRow.location || "Không ghi nhận địa điểm"}</p>
                 <p className="font-mono text-xs text-gray-500 mb-1">
                    GPS: {selectedRow.gps_lat && selectedRow.gps_lng ? `${selectedRow.gps_lat}, ${selectedRow.gps_lng}` : "Không có tọa độ"}
                 </p>
                 {modalAddress && <p className="text-[11px] text-emerald-200/80 leading-snug">{modalAddress}</p>}
              </div>
              
              <div className="rounded-xl border border-gray-800 bg-white/5 p-3 flex justify-between items-center">
                 <p className="flex items-center gap-1.5 text-[11px] text-gray-500"><Smartphone className="h-3.5 w-3.5" /> Nguồn điểm danh</p>
                 <p className="text-sm text-gray-200 capitalize">{selectedRow.source}</p>
              </div>
              
              <button onClick={() => setSelectedRow(null)} className="w-full py-3 rounded-xl bg-white/10 text-white font-semibold mt-2 hover:bg-white/20 transition-colors">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
