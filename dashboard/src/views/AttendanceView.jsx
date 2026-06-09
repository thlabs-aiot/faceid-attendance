import { useEffect, useState, useRef } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Loader2 } from "lucide-react";
import { recognize, isLoggedIn } from "../lib/api";
import { getGps, reverseGeocode } from "../lib/capture";
import CameraView from "../components/CameraView";

export default function AttendanceView({ goSettings }) {
  const [gps, setGps] = useState(null);
  const [gpsAddress, setGpsAddress] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const logged = isLoggedIn();
  const resultTimer = useRef(null);

  // Tự động cập nhật GPS mỗi 10 giây
  useEffect(() => {
    getGps().then(setGps);
    const t = setInterval(() => getGps().then(setGps), 10000);
    return () => clearInterval(t);
  }, []);

  // Lấy địa chỉ cụ thể (Reverse Geocode) khi có tọa độ mới
  useEffect(() => {
    if (gps && gps.lat && gps.lng) {
      reverseGeocode(gps.lat, gps.lng).then(setGpsAddress);
    }
  }, [gps]);

  // Tự ẩn kết quả sau 8 giây
  useEffect(() => {
    if (result || error) {
      clearTimeout(resultTimer.current);
      resultTimer.current = setTimeout(() => { setResult(null); setError(null); }, 8000);
    }
    return () => clearTimeout(resultTimer.current);
  }, [result, error]);

  // Watermark tự động (thời gian + GPS + địa chỉ)
  const watermark = () => {
    const lines = [new Date().toLocaleString("vi-VN")];
    if (gps) lines.push(`GPS: ${gps.lat.toFixed(5)}, ${gps.lng.toFixed(5)}`);
    else lines.push("GPS: không có");
    if (gpsAddress) lines.push(gpsAddress);
    return lines;
  };

  const onShot = async (blob) => {
    setError(null); setResult(null);
    setBusy(true);
    try {
      const location = localStorage.getItem("lastLocation") || "";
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
    <div className="mx-auto w-full max-w-md space-y-3">
      {/* Kết quả nhận diện — hiện ở ĐẦU */}
      {busy && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#00F0FF]/30 bg-[#00F0FF]/5 px-4 py-3 animate-slide-in">
          <Loader2 className="h-5 w-5 animate-spin text-[#00F0FF]" />
          <span className="text-sm text-[#00F0FF]">Đang nhận diện...</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#FF3B30]/30 bg-[#FF3B30]/10 px-4 py-3 text-[#FF3B30] animate-slide-in">
          <XCircle className="h-5 w-5 shrink-0" /> <span className="text-sm">{error}</span>
        </div>
      )}

      {result && result.matched && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 animate-slide-in">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-1 h-10 w-10 shrink-0 text-emerald-400" />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-white truncate">{result.employee.full_name}</p>
              <p className="text-xs text-emerald-300/80 mb-2">
                {result.employee.employee_code} · {result.employee.department || ""}
              </p>
              
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-black/20 p-2">
                  <p className="text-gray-500 mb-0.5">Thời gian</p>
                  <p className="font-mono text-gray-200">{new Date(result.timestamp).toLocaleTimeString("vi-VN")}</p>
                </div>
                <div className="rounded-lg bg-black/20 p-2">
                  <p className="text-gray-500 mb-0.5">Tọa độ GPS</p>
                  <p className="font-mono text-gray-200 mb-1">{gps ? `${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}` : "Không có"}</p>
                  {gpsAddress && <p className="text-emerald-200/80 text-[10px] leading-tight truncate" title={gpsAddress}>{gpsAddress}</p>}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-lg font-bold text-[#00F0FF]">{(result.confidence * 100).toFixed(0)}%</p>
              <p className="text-[10px] text-gray-500">Độ tin cậy</p>
            </div>
          </div>
        </div>
      )}

      {result && !result.matched && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#FF3B30]/40 bg-[#FF3B30]/10 p-4 animate-slide-in">
          <XCircle className="h-10 w-10 shrink-0 text-[#FF3B30]" />
          <div>
            <p className="font-bold text-white">Không nhận diện</p>
            <p className="text-xs text-red-200">{result.message}</p>
          </div>
        </div>
      )}

      {/* Camera + nút chụp */}
      <CameraView onCapture={onShot} captureLabel="Điểm danh"
        watermark={watermark} busy={busy} defaultFacing="user" />
    </div>
  );
}

