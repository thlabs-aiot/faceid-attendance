import { useEffect, useState } from "react";
import { MapPin, Clock, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { recognize, isLoggedIn } from "../lib/api";
import { getGps } from "../lib/capture";
import CameraView from "../components/CameraView";

export default function AttendanceView({ goSettings }) {
  const [now, setNow] = useState(new Date());
  const [location, setLocation] = useState(localStorage.getItem("lastLocation") || "");
  const [gps, setGps] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const logged = isLoggedIn();

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    getGps().then(setGps);
    return () => clearInterval(t);
  }, []);

  // Nội dung dấu chìm in lên ảnh lúc chụp.
  const watermark = () => [
    new Date().toLocaleString("vi-VN"),
    gps ? `GPS: ${gps.lat.toFixed(5)}, ${gps.lng.toFixed(5)}` : "GPS: không có",
    location ? `Địa điểm: ${location}` : null,
  ];

  const onShot = async (blob) => {
    setError(null); setResult(null);
    localStorage.setItem("lastLocation", location);
    setBusy(true);
    try {
      const r = await recognize(blob, { location, gps });
      setResult(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!logged) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-400" />
        <p className="mb-4 text-amber-200">Bạn cần đăng nhập & cấu hình server trước khi điểm danh.</p>
        <button onClick={goSettings} className="rounded-xl bg-amber-500 px-5 py-2.5 font-semibold text-black">
          Tới phần Cài đặt
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <div className="rounded-2xl border border-gray-800 bg-white/5 p-4 backdrop-blur-md">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-[#00F0FF]">
            <Clock className="h-4 w-4" /> <span className="font-mono tabular-nums">{now.toLocaleTimeString("vi-VN")}</span>
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <MapPin className="h-3.5 w-3.5" />
            {gps ? `${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}` : "đang lấy GPS..."}
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-gray-700 bg-black/30 px-3">
          <MapPin className="h-4 w-4 text-gray-500" />
          <input value={location} onChange={(e) => setLocation(e.target.value)}
            placeholder="Địa điểm (VD: Cổng chính - Xưởng B)"
            className="w-full bg-transparent py-3 text-gray-100 placeholder:text-gray-600 focus:outline-none" />
        </div>
      </div>

      <CameraView onCapture={onShot} captureLabel="Chụp để điểm danh"
        watermark={watermark} busy={busy} defaultFacing="user" />

      <p className="text-center text-xs text-gray-500">
        Ảnh chụp sẽ đóng dấu chìm thời gian + vị trí, lưu vào lịch sử và gửi server nhận diện.
      </p>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#FF3B30]/30 bg-[#FF3B30]/10 px-4 py-4 text-[#FF3B30]">
          <XCircle className="h-5 w-5 shrink-0" /> <span className="text-sm">{error}</span>
        </div>
      )}

      {result && result.matched && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center animate-slide-in">
          <CheckCircle2 className="mx-auto mb-2 h-12 w-12 text-emerald-400" />
          <p className="text-2xl font-bold text-white">{result.employee.full_name}</p>
          <p className="text-sm text-emerald-300/80">
            {result.employee.employee_code} · {result.employee.department || ""}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-black/20 p-2">
              <p className="text-gray-500">Độ tin cậy</p>
              <p className="font-mono text-[#00F0FF]">{(result.confidence * 100).toFixed(1)}%</p>
            </div>
            <div className="rounded-lg bg-black/20 p-2">
              <p className="text-gray-500">Thời gian</p>
              <p className="font-mono text-gray-200">{new Date(result.timestamp).toLocaleTimeString("vi-VN")}</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-emerald-200">{result.message}</p>
        </div>
      )}

      {result && !result.matched && (
        <div className="rounded-2xl border border-[#FF3B30]/40 bg-[#FF3B30]/10 p-5 text-center animate-slide-in">
          <XCircle className="mx-auto mb-2 h-12 w-12 text-[#FF3B30]" />
          <p className="text-lg font-bold text-white">Không nhận diện</p>
          <p className="mt-1 text-sm text-red-200">{result.message}</p>
        </div>
      )}
    </div>
  );
}
