import { useEffect, useState, useCallback } from "react";
import { Camera, MapPin, ShieldCheck, CheckCircle2, XCircle, Loader2, RefreshCw, Settings } from "lucide-react";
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
  if (state === "prompt")
    return <span className="text-xs text-amber-400">Chưa cấp</span>;
  return <span className="text-xs text-gray-500">Đang kiểm tra...</span>;
}

export default function PermissionsGate() {
  const [status, setStatus] = useState(null);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  const checkPerms = useCallback(async () => {
    setChecking(true);
    try {
      const s = await getPermissionStatus();
      setStatus(s);
      // Chỉ hiện trên app native và khi còn quyền chưa được cấp
      if (s.native && (s.camera !== "granted" || s.location !== "granted") && !localStorage.getItem("permsSkipped"))
        setShow(true);
      else if (s.camera === "granted" && s.location === "granted")
        setShow(false);
    } catch (e) {
      console.error("[PermissionsGate] checkPerms error:", e);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkPerms();
  }, [checkPerms]);

  // Re-check khi app quay lại foreground (sau khi user mở Settings)
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && show) {
        checkPerms();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [show, checkPerms]);

  if (!show || !status) return null;

  const grant = async () => {
    setBusy(true);
    try {
      const s = await requestAllPermissions();
      setStatus(s);
      if (s.camera === "granted" && s.location === "granted") setShow(false);
    } catch (e) {
      console.error("[PermissionsGate] grant error:", e);
    } finally {
      setBusy(false);
    }
  };

  const retry = async () => {
    setBusy(true);
    await checkPerms();
    setBusy(false);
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

        {checking ? (
          <div className="flex items-center justify-center gap-2 py-6 text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">Đang kiểm tra quyền...</span>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {PERMS.map(({ key, icon: Icon, title, desc }) => (
                <div key={key} className={`flex items-start gap-3 rounded-xl border p-3 ${
                  status[key] === "granted"
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : status[key] === "denied"
                    ? "border-[#FF3B30]/30 bg-[#FF3B30]/5"
                    : "border-gray-800 bg-white/5"
                }`}>
                  <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                    status[key] === "granted"
                      ? "bg-emerald-500/10 text-emerald-400"
                      : status[key] === "denied"
                      ? "bg-[#FF3B30]/10 text-[#FF3B30]"
                      : "bg-[#00F0FF]/10 text-[#00F0FF]"
                  }`}>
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
              <div className="mt-3 rounded-lg bg-[#FF3B30]/10 px-3 py-3 text-xs text-[#FF3B30]">
                <p className="mb-2 font-semibold flex items-center gap-1.5">
                  <Settings className="h-3.5 w-3.5" /> Quyền bị từ chối vĩnh viễn
                </p>
                <p className="mb-1">Android không cho phép xin lại quyền đã bị từ chối. Hãy cấp thủ công:</p>
                <ol className="ml-4 list-decimal space-y-0.5 text-[#FF9B94]">
                  <li>Mở <b>Cài đặt điện thoại</b></li>
                  <li>Vào <b>Ứng dụng</b> → tìm <b>FaceID Attendance</b></li>
                  <li>Bấm <b>Quyền</b> (Permissions)</li>
                  <li>Bật <b>Camera</b> và <b>Vị trí</b></li>
                  <li>Quay lại app → bấm <b>Kiểm tra lại</b></li>
                </ol>
              </div>
            )}

            <div className="mt-5 space-y-2">
              {!anyDenied && (
                <button onClick={grant} disabled={busy || allGranted}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0057FF] to-[#00F0FF] py-3 font-semibold text-white disabled:opacity-50">
                  {busy ? <><Loader2 className="h-5 w-5 animate-spin" /> Đang xin quyền...</>
                        : allGranted ? "Đã cấp đủ quyền" : "Cấp quyền"}
                </button>
              )}

              {anyDenied && (
                <button onClick={retry} disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0057FF] to-[#00F0FF] py-3 font-semibold text-white disabled:opacity-50">
                  {busy ? <><Loader2 className="h-5 w-5 animate-spin" /> Đang kiểm tra...</>
                        : <><RefreshCw className="h-4 w-4" /> Kiểm tra lại</>}
                </button>
              )}

              <button onClick={skip} className="w-full py-2 text-sm text-gray-500">
                {allGranted ? "Đóng" : "Để sau"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

