import { useEffect, useState } from "react";
import { Camera, MapPin, ShieldCheck, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { getPermissionStatus, requestAllPermissions, isNative } from "../lib/capture";

const PERMS = [
  { key: "camera", icon: Camera, title: "Camera", desc: "Chụp ảnh khuôn mặt để đăng ký & điểm danh" },
  { key: "location", icon: MapPin, title: "Vị trí (GPS)", desc: "Ghi nhận địa điểm điểm danh, chèn vào ảnh" },
];

function Badge({ state }) {
  if (state === "granted")
    return <span className="flex items-center gap-1 text-xs text-emerald-400"><CheckCircle2 className="h-4 w-4" /> Đã cấp</span>;
  if (state === "denied")
    return <span className="flex items-center gap-1 text-xs text-[#FF3B30]"><XCircle className="h-4 w-4" /> Bị từ chối</span>;
  return <span className="text-xs text-amber-400">Chưa cấp</span>;
}

export default function PermissionsGate() {
  const [status, setStatus] = useState(null);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getPermissionStatus();
      setStatus(s);
      // Chỉ hiện trên app native và khi còn quyền chưa được cấp
      if (s.native && (s.camera !== "granted" || s.location !== "granted") && !localStorage.getItem("permsSkipped"))
        setShow(true);
    })();
  }, []);

  if (!show || !status) return null;

  const grant = async () => {
    setBusy(true);
    const s = await requestAllPermissions();
    setStatus(s);
    setBusy(false);
    if (s.camera === "granted" && s.location === "granted") setShow(false);
  };

  const skip = () => { localStorage.setItem("permsSkipped", "1"); setShow(false); };
  const allGranted = status.camera === "granted" && status.location === "granted";
  const anyDenied = status.camera === "denied" || status.location === "denied";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border border-gray-800 bg-[#0B0F19] p-6 shadow-2xl">
        <div className="mb-4 flex flex-col items-center text-center">
          <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#0057FF] to-[#00F0FF] shadow-[0_0_22px_rgba(0,240,255,0.5)]">
            <ShieldCheck className="h-7 w-7 text-white" />
          </div>
          <h2 className="text-lg font-bold text-white">Ứng dụng cần các quyền sau</h2>
          <p className="mt-1 text-sm text-gray-400">Để chụp ảnh nhận diện và ghi nhận vị trí điểm danh.</p>
        </div>

        <div className="space-y-3">
          {PERMS.map(({ key, icon: Icon, title, desc }) => (
            <div key={key} className="flex items-start gap-3 rounded-xl border border-gray-800 bg-white/5 p-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#00F0FF]/10 text-[#00F0FF]">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-gray-100">{title}</p>
                  <Badge state={status[key]} />
                </div>
                <p className="text-xs text-gray-500">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {anyDenied && (
          <p className="mt-3 rounded-lg bg-[#FF3B30]/10 px-3 py-2 text-xs text-[#FF3B30]">
            Một số quyền bị từ chối. Vào <b>Cài đặt điện thoại → Ứng dụng → FaceID Attendance → Quyền</b> để bật thủ công.
          </p>
        )}

        <button onClick={grant} disabled={busy || allGranted}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0057FF] to-[#00F0FF] py-3 font-semibold text-white disabled:opacity-50">
          {busy ? <><Loader2 className="h-5 w-5 animate-spin" /> Đang xin quyền...</>
                : allGranted ? "Đã cấp đủ quyền" : "Cấp quyền"}
        </button>
        <button onClick={skip} className="mt-2 w-full py-2 text-sm text-gray-500">
          {allGranted ? "Đóng" : "Để sau"}
        </button>
      </div>
    </div>
  );
}
