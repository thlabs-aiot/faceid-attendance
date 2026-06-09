import { useState } from "react";
import {
  UserPlus, Camera, CheckCircle2, XCircle, Trash2, AlertTriangle, ArrowLeft,
} from "lucide-react";
import { enroll, isLoggedIn } from "../lib/api";
import { capturePhoto } from "../lib/capture";

const STEPS = [
  { label: "front", text: "Nhìn thẳng vào camera" },
  { label: "left", text: "Quay mặt sang TRÁI một chút" },
  { label: "right", text: "Quay mặt sang PHẢI một chút" },
  { label: "up", text: "Ngẩng đầu LÊN một chút" },
  { label: "down", text: "Cúi đầu XUỐNG một chút" },
];

export default function EnrollView({ goSettings }) {
  const [phase, setPhase] = useState("info"); // info | scan
  const [info, setInfo] = useState({ employee_code: "", full_name: "", department: "", job_title: "" });
  const [captures, setCaptures] = useState([]); // {blob, label, url}
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // {ok, text}

  const set = (k) => (e) => setInfo({ ...info, [k]: e.target.value });

  if (!isLoggedIn()) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-400" />
        <p className="mb-4 text-amber-200">Cần đăng nhập & cấu hình server trước khi đăng ký khuôn mặt.</p>
        <button onClick={goSettings} className="rounded-xl bg-amber-500 px-5 py-2.5 font-semibold text-black">Tới Cài đặt</button>
      </div>
    );
  }

  const toScan = () => {
    if (!info.employee_code.trim() || !info.full_name.trim()) {
      setResult({ ok: false, text: "Nhập Mã NV và Họ tên." });
      return;
    }
    setResult(null);
    setPhase("scan");
  };

  const captureStep = async () => {
    setResult(null);
    try {
      const blob = await capturePhoto();
      if (!blob) return;
      const label = STEPS[Math.min(captures.length, STEPS.length - 1)].label;
      setCaptures((c) => [...c, { blob, label, url: URL.createObjectURL(blob) }]);
    } catch (e) {
      setResult({ ok: false, text: e.message });
    }
  };

  const removeAt = (i) => setCaptures((c) => c.filter((_, idx) => idx !== i));

  const submit = async () => {
    setBusy(true); setResult(null);
    try {
      const r = await enroll(info, captures);
      setResult({ ok: true, text: r.message });
      setCaptures([]);
      setInfo({ employee_code: "", full_name: "", department: "", job_title: "" });
      setPhase("info");
    } catch (e) {
      setResult({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const nextStep = Math.min(captures.length, STEPS.length - 1);

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <h2 className="flex items-center gap-2 text-lg font-bold text-white">
        <UserPlus className="h-5 w-5 text-[#00F0FF]" /> Đăng ký khuôn mặt
      </h2>

      {phase === "info" && (
        <div className="space-y-3 rounded-2xl border border-gray-800 bg-white/5 p-5 backdrop-blur-md">
          <p className="text-xs text-gray-500">Bước 1 — Thông tin nhân viên</p>
          {[
            { k: "employee_code", ph: "Mã nhân viên *  (VD: NV001)" },
            { k: "full_name", ph: "Họ và tên *  (VD: Nguyễn Văn A)" },
            { k: "department", ph: "Phòng / Tổ  (VD: Tổ lắp ráp)" },
            { k: "job_title", ph: "Công việc  (VD: Công nhân)" },
          ].map((f) => (
            <input key={f.k} value={info[f.k]} onChange={set(f.k)} placeholder={f.ph}
              className="w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 placeholder:text-gray-600 focus:border-[#00F0FF] focus:outline-none" />
          ))}
          <button onClick={toScan}
            className="w-full rounded-xl bg-gradient-to-r from-[#0057FF] to-[#00F0FF] py-3 font-semibold text-white">
            Tiếp tục quét khuôn mặt →
          </button>
        </div>
      )}

      {phase === "scan" && (
        <div className="space-y-4">
          <button onClick={() => setPhase("info")} className="flex items-center gap-1 text-sm text-gray-400">
            <ArrowLeft className="h-4 w-4" /> Sửa thông tin
          </button>

          <div className="rounded-2xl border border-gray-800 bg-white/5 p-4 text-center backdrop-blur-md">
            <p className="text-xs text-gray-500">Bước 2 — Chụp các góc mặt ({captures.length}/{STEPS.length})</p>
            <p className="my-2 rounded-lg bg-amber-500/10 py-2 text-base font-semibold text-amber-300">
              {captures.length >= STEPS.length ? "Đã đủ góc! Có thể hoàn tất." : STEPS[nextStep].text}
            </p>
            <button onClick={captureStep}
              className="mx-auto flex items-center gap-2 rounded-xl bg-[#00F0FF]/15 px-5 py-3 font-semibold text-[#00F0FF] ring-1 ring-[#00F0FF]/40">
              <Camera className="h-5 w-5" /> Chụp góc này
            </button>
          </div>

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
        <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
          result.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-[#FF3B30]/30 bg-[#FF3B30]/10 text-[#FF3B30]"}`}>
          {result.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {result.text}
        </div>
      )}
    </div>
  );
}
