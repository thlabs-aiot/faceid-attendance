import { useEffect, useRef, useState } from "react";
import { Camera, SwitchCamera, VideoOff } from "lucide-react";
import { ensurePermissions } from "../lib/capture";

// Camera live lớn + tracking khuôn mặt cơ bản (FaceDetector nếu thiết bị hỗ trợ)
// + đóng dấu chìm (thời gian, GPS, địa điểm) khi chụp.
//
// props:
//   onCapture(blob)         - nhận ảnh JPEG đã chụp (kèm watermark nếu có)
//   captureLabel            - chữ trên nút chụp
//   watermark()             - hàm trả về mảng dòng chữ để in chìm (tính lúc chụp)
//   busy                    - khoá nút khi đang xử lý
//   defaultFacing           - "user" | "environment"
export default function CameraView({
  onCapture, captureLabel = "Chụp", watermark = null, busy = false,
  defaultFacing = "user",
}) {
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const [facing, setFacing] = useState(defaultFacing);
  const [state, setState] = useState("loading"); // loading | on | off
  const [faceCount, setFaceCount] = useState(0);
  const [trackable, setTrackable] = useState(true);

  // Mở camera theo hướng đang chọn
  useEffect(() => {
    let stream;
    let stopped = false;
    (async () => {
      setState("loading");
      await ensurePermissions();
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
          throw new Error("insecure");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setState("on");
      } catch {
        setState("off");
      }
    })();
    return () => { stopped = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [facing]);

  // Vòng lặp tracking khuôn mặt
  useEffect(() => {
    if (state !== "on") return;
    let detector = null;
    try {
      if ("FaceDetector" in window)
        detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 5 });
      else setTrackable(false);
    } catch { setTrackable(false); }

    let running = true, inFlight = false;
    const tick = async () => {
      if (!running) return;
      const v = videoRef.current, cv = overlayRef.current;
      if (v && cv && v.videoWidth) {
        cv.width = v.videoWidth; cv.height = v.videoHeight;
        const ctx = cv.getContext("2d");
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (detector && !inFlight) {
          inFlight = true;
          try {
            const faces = await detector.detect(v);
            setFaceCount(faces.length);
            ctx.clearRect(0, 0, cv.width, cv.height);
            for (const f of faces) drawBox(ctx, f.boundingBox);
          } catch { setTrackable(false); }
          finally { inFlight = false; }
        }
      }
      if (running) requestAnimationFrame(() => setTimeout(tick, 200));
    };
    tick();
    return () => { running = false; };
  }, [state]);

  function drawBox(ctx, b) {
    const color = "#00F0FF";
    ctx.lineWidth = Math.max(2, ctx.canvas.width * 0.004);
    ctx.strokeStyle = color;
    ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.strokeRect(b.x, b.y, b.width, b.height);
    // 4 góc đậm
    const L = Math.min(b.width, b.height) * 0.22;
    ctx.lineWidth *= 1.8;
    const cs = [
      [b.x, b.y, 1, 1], [b.x + b.width, b.y, -1, 1],
      [b.x, b.y + b.height, 1, -1], [b.x + b.width, b.y + b.height, -1, -1],
    ];
    for (const [x, y, sx, sy] of cs) {
      ctx.beginPath();
      ctx.moveTo(x + sx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * L);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }

  function drawWatermark(ctx, w, h, lines) {
    const fs = Math.round(w * 0.032);
    const pad = fs * 0.6;
    const bh = lines.length * fs * 1.35 + pad * 1.5;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, h - bh, w, bh);
    ctx.font = `600 ${fs}px system-ui, sans-serif`;
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.9)"; ctx.shadowBlur = 4;
    lines.forEach((ln, i) => {
      ctx.fillStyle = i === 0 ? "#00F0FF" : "#ffffff";
      ctx.fillText(ln, pad, h - bh + pad * 0.7 + i * fs * 1.35);
    });
    ctx.shadowBlur = 0;
  }

  async function snap() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    const ctx = c.getContext("2d");
    ctx.drawImage(v, 0, 0, c.width, c.height);
    if (watermark) {
      const lines = (watermark() || []).filter(Boolean);
      if (lines.length) drawWatermark(ctx, c.width, c.height, lines);
    }
    c.toBlob((b) => b && onCapture(b), "image/jpeg", 0.9);
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl border border-gray-800 bg-black ring-1 ring-inset ring-[#00F0FF]/20">
        <div className="relative aspect-[3/4] w-full">
          <video ref={videoRef} muted playsInline
            className={`h-full w-full object-cover ${facing === "user" ? "scale-x-[-1]" : ""}`} />
          <canvas ref={overlayRef}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${facing === "user" ? "scale-x-[-1]" : ""}`} />

          {/* khung hướng dẫn khi chưa tracking được */}
          {state === "on" && !trackable && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-[55%] w-[62%] rounded-[50%/40%] border-2 border-dashed border-white/70" />
            </div>
          )}

          {/* trạng thái */}
          {state === "on" && (
            <div className="absolute left-2 top-2 flex items-center gap-1.5 rounded-lg bg-black/50 px-2 py-1 text-[11px] backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] animate-pulse-glow" />
              {trackable ? (
                <span className="text-[#00F0FF]">{faceCount > 0 ? `Phát hiện ${faceCount} khuôn mặt` : "Đang tìm khuôn mặt..."}</span>
              ) : (
                <span className="text-gray-300">Đưa mặt vào khung</span>
              )}
            </div>
          )}

          {/* nút đổi camera trước/sau */}
          {state === "on" && (
            <button onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
              className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-lg bg-black/50 text-gray-200 backdrop-blur">
              <SwitchCamera className="h-4 w-4" />
            </button>
          )}

          {state === "loading" && (
            <div className="absolute inset-0 grid place-items-center text-gray-400">
              <span className="animate-pulse">Đang mở camera...</span>
            </div>
          )}
          {state === "off" && (
            <div className="absolute inset-0 grid place-items-center px-6 text-center text-gray-400">
              <div><VideoOff className="mx-auto mb-2 h-8 w-8 text-[#FF3B30]" />
                <p className="text-sm">Không mở được camera. Hãy cấp quyền Camera cho ứng dụng.</p></div>
            </div>
          )}
        </div>
      </div>

      <button onClick={snap} disabled={busy || state !== "on"}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0057FF] to-[#00F0FF] py-4 text-lg font-bold text-white disabled:opacity-50">
        <Camera className="h-6 w-6" /> {busy ? "Đang xử lý..." : captureLabel}
      </button>
    </div>
  );
}
