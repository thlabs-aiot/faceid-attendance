import { useState } from "react";
import {
  UserPlus, CheckCircle2, XCircle, Trash2, ArrowLeft,
} from "lucide-react";
import { register } from "../lib/api";
import CameraView from "./CameraView";

const STEPS = [
  { label: "front", text: "Nhìn thẳng vào camera" },
  { label: "left", text: "Quay mặt sang TRÁI một chút" },
  { label: "right", text: "Quay mặt sang PHẢI một chút" },
  { label: "up", text: "Ngẩng đầu LÊN một chút" },
  { label: "down", text: "Cúi đầu XUỐNG một chút" },
];

export default function RegisterView({ onCancel }) {
  const [phase, setPhase] = useState("info"); // info | scan
  const [info, setInfo] = useState({ username: "", password: "", employee_code: "", full_name: "", department: "" });
  const [captures, setCaptures] = useState([]); // {blob, label, url}
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // {ok, text}

  const set = (k) => (e) => setInfo({ ...info, [k]: e.target.value });

  const toScan = () => {
    if (!info.username.trim() || !info.password.trim() || !info.employee_code.trim() || !info.full_name.trim()) {
      setResult({ ok: false, text: "Vui lòng nhập đủ Tên đăng nhập, Mật khẩu, Mã NV và Họ tên." });
      return;
    }
    setResult(null);
    setPhase("scan");
  };

  const onShot = (blob) => {
    setResult(null);
    const label = STEPS[Math.min(captures.length, STEPS.length - 1)].label;
    setCaptures((c) => [...c, { blob, label, url: URL.createObjectURL(blob) }]);
  };

  const removeAt = (i) => setCaptures((c) => c.filter((_, idx) => idx !== i));

  const submit = async () => {
    setBusy(true); setResult(null);
    try {
      const r = await register(info, captures);
      setResult({ ok: true, text: r.message });
      setCaptures([]);
      setInfo({ username: "", password: "", employee_code: "", full_name: "", department: "" });
      setPhase("info");
    } catch (e) {
      setResult({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const nextStep = Math.min(captures.length, STEPS.length - 1);

  return (
    <div className="rounded-2xl border border-gray-800 bg-white/5 p-5 backdrop-blur-md">
      <div className="flex items-center justify-between mb-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <UserPlus className="h-5 w-5 text-[#00F0FF]" /> Đăng ký tài khoản
        </h2>
        <button onClick={onCancel} className="text-sm text-gray-400 hover:text-white">
          <XCircle className="h-5 w-5" />
        </button>
      </div>

      {phase === "info" && (
        <div className="space-y-3">
          <p className="text-xs text-gray-500">Bước 1 — Thông tin cá nhân & Tài khoản</p>
          <input value={info.username} onChange={set("username")} placeholder="Tên đăng nhập *"
            className="w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 placeholder:text-gray-600 focus:border-[#00F0FF] focus:outline-none" />
          <input type="password" value={info.password} onChange={set("password")} placeholder="Mật khẩu *"
            className="w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 placeholder:text-gray-600 focus:border-[#00F0FF] focus:outline-none" />
          <input value={info.employee_code} onChange={set("employee_code")} placeholder="Mã nhân viên *  (VD: NV001)"
            className="w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 placeholder:text-gray-600 focus:border-[#00F0FF] focus:outline-none" />
          <input value={info.full_name} onChange={set("full_name")} placeholder="Họ và tên *  (VD: Nguyễn Văn A)"
            className="w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 placeholder:text-gray-600 focus:border-[#00F0FF] focus:outline-none" />
          <input value={info.department} onChange={set("department")} placeholder="Phòng / Tổ  (VD: Tổ lắp ráp)"
            className="w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 placeholder:text-gray-600 focus:border-[#00F0FF] focus:outline-none" />
          
          <button onClick={toScan}
            className="w-full rounded-xl bg-gradient-to-r from-[#0057FF] to-[#00F0FF] py-3 font-semibold text-white mt-2">
            Tiếp tục quét khuôn mặt →
          </button>
        </div>
      )}

      {phase === "scan" && (
        <div className="space-y-4">
          <button onClick={() => setPhase("info")} className="flex items-center gap-1 text-sm text-gray-400">
            <ArrowLeft className="h-4 w-4" /> Sửa thông tin
          </button>

          <div className="text-center">
            <p className="text-xs text-gray-500">Bước 2 — Chụp các góc mặt ({captures.length}/{STEPS.length})</p>
            <p className="my-2 rounded-lg bg-amber-500/10 py-2 text-base font-semibold text-amber-300">
              {captures.length >= STEPS.length ? "Đã đủ góc! Có thể hoàn tất." : STEPS[nextStep].text}
            </p>
          </div>

          <CameraView onCapture={onShot} captureLabel="Chụp góc này" defaultFacing="user" />

          {captures.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {captures.map((c, i) => (
                <div key={i} className="relative">
                  <img src={c.url} alt="" className="h-16 w-16 rounded-lg border-2 border-emerald-400 object-cover" />
                  <button onClick={() => removeAt(i)}
                    className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#FF3B30] text-white">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-gray-500">Cần tối thiểu 3 góc. Càng nhiều góc, nhận diện càng chính xác.</p>
          <button onClick={submit} disabled={busy || captures.length < 3}
            className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-black disabled:opacity-40">
            {busy ? "Đang gửi & học khuôn mặt..." : "✅ Hoàn tất đăng ký"}
          </button>
        </div>
      )}

      {result && (
        <div className={`mt-3 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
          result.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-[#FF3B30]/30 bg-[#FF3B30]/10 text-[#FF3B30]"}`}>
          {result.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {result.text}
        </div>
      )}
    </div>
  );
}
