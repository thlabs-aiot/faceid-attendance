import { useState } from "react";
import { Server, LogIn, LogOut, CheckCircle2, XCircle, Wifi, ShieldCheck, UserPlus } from "lucide-react";
import { getBackendUrl, setBackendUrl, login, logout, ping, isLoggedIn, getUser } from "../lib/api";
import { requestAllPermissions, isNative } from "../lib/capture";
import RegisterView from "../components/RegisterView";

export default function SettingsView({ onAuthChange }) {
  const [url, setUrl] = useState(getBackendUrl());
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // {ok, text}
  const [showRegister, setShowRegister] = useState(false);
  const logged = isLoggedIn();

  const save = () => { setBackendUrl(url); setMsg({ ok: true, text: "Đã lưu địa chỉ server." }); };

  const test = async () => {
    setBackendUrl(url); setBusy(true); setMsg(null);
    try { await ping(); setMsg({ ok: true, text: "Kết nối server thành công ✓" }); }
    catch (e) { setMsg({ ok: false, text: e.message }); }
    finally { setBusy(false); }
  };

  const doLogin = async () => {
    setBackendUrl(url); setBusy(true); setMsg(null);
    try {
      const r = await login(username, password);
      setMsg({ ok: true, text: `Đăng nhập thành công: ${r.username}` });
      onAuthChange?.();
    } catch (e) { setMsg({ ok: false, text: e.message }); }
    finally { setBusy(false); }
  };

  const doLogout = () => { logout(); setMsg({ ok: true, text: "Đã đăng xuất." }); onAuthChange?.(); };

  const askPerms = async () => {
    localStorage.removeItem("permsSkipped");
    const s = await requestAllPermissions();
    if (s.camera === "granted" && s.location === "granted")
      setMsg({ ok: true, text: "Đã cấp đủ quyền Camera & Vị trí." });
    else
      setMsg({ ok: false, text: "Còn quyền chưa cấp. Có thể vào Cài đặt điện thoại → Ứng dụng để bật." });
  };

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <div className="rounded-2xl border border-gray-800 bg-white/5 p-5 backdrop-blur-md">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-white">
          <Server className="h-5 w-5 text-[#00F0FF]" /> Kết nối Server
        </h2>
        <p className="mb-4 text-xs text-gray-500">
          Địa chỉ máy chạy backend (cùng wifi). VD: http://192.168.1.68:8000
        </p>
        <label className="mb-1 block text-sm text-gray-400">Địa chỉ server</label>
        <input value={url} onChange={(e) => setUrl(e.target.value)}
          className="w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 focus:border-[#00F0FF] focus:outline-none"
          placeholder="http://192.168.1.68:8000" />
        <div className="mt-3 flex gap-2">
          <button onClick={save} className="flex-1 rounded-xl bg-white/10 py-2.5 text-sm font-semibold text-gray-200">Lưu</button>
          <button onClick={test} disabled={busy}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0057FF] py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            <Wifi className="h-4 w-4" /> {busy ? "..." : "Kiểm tra"}
          </button>
        </div>
      </div>

      {!logged && showRegister ? (
        <RegisterView onCancel={() => setShowRegister(false)} />
      ) : (
        <div className="rounded-2xl border border-gray-800 bg-white/5 p-5 backdrop-blur-md">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
            <LogIn className="h-5 w-5 text-[#00F0FF]" /> Đăng nhập
          </h2>
          {logged ? (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
              <span className="text-sm text-emerald-300">Đang đăng nhập: <b>{getUser()}</b></span>
              <button onClick={doLogout} className="flex items-center gap-1.5 text-sm text-[#FF3B30]">
                <LogOut className="h-4 w-4" /> Đăng xuất
              </button>
            </div>
          ) : (
            <>
              <label className="mb-1 block text-sm text-gray-400">Tài khoản</label>
              <input value={username} onChange={(e) => setUsername(e.target.value)}
                className="mb-3 w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 focus:border-[#00F0FF] focus:outline-none" />
              <label className="mb-1 block text-sm text-gray-400">Mật khẩu</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && doLogin()}
                className="mb-4 w-full rounded-xl border border-gray-700 bg-black/30 px-4 py-3 text-gray-100 focus:border-[#00F0FF] focus:outline-none"
                placeholder="••••••" />
              <button onClick={doLogin} disabled={busy}
                className="w-full rounded-xl bg-gradient-to-r from-[#0057FF] to-[#00F0FF] py-3 font-semibold text-white disabled:opacity-50">
                {busy ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
              
              <div className="mt-4 border-t border-gray-800 pt-4 text-center">
                <p className="text-sm text-gray-400">Chưa có tài khoản?</p>
                <button onClick={() => setShowRegister(true)}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-[#00F0FF]/50 bg-[#00F0FF]/10 py-2.5 font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/20">
                  <UserPlus className="h-4 w-4" /> Đăng ký ngay
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {isNative() && (
        <div className="rounded-2xl border border-gray-800 bg-white/5 p-5 backdrop-blur-md">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-white">
            <ShieldCheck className="h-5 w-5 text-[#00F0FF]" /> Quyền ứng dụng
          </h2>
          <p className="mb-4 text-xs text-gray-500">Camera (chụp nhận diện) & Vị trí (GPS điểm danh).</p>
          <button onClick={askPerms}
            className="w-full rounded-xl bg-white/10 py-2.5 text-sm font-semibold text-gray-200">
            Cấp / kiểm tra quyền Camera & Vị trí
          </button>
        </div>
      )}

      {msg && (
        <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
          msg.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                 : "border-[#FF3B30]/30 bg-[#FF3B30]/10 text-[#FF3B30]"}`}>
          {msg.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          {msg.text}
        </div>
      )}
    </div>
  );
}
