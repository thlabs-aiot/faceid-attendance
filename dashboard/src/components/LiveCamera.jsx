import { useEffect, useRef, useState } from "react";
import { Video, VideoOff, Maximize2, Radio } from "lucide-react";

// Khung nhận diện (bounding box) phát sáng, có nhãn tên + độ tin cậy.
function FaceBox({ box, label, confidence, danger }) {
  const color = danger ? "#FF3B30" : "#00F0FF";
  return (
    <div
      className="absolute rounded-md transition-all duration-700 ease-out"
      style={{
        left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%`,
        border: `2px solid ${color}`,
        boxShadow: `0 0 18px ${color}aa, inset 0 0 12px ${color}33`,
      }}
    >
      {/* 4 góc kỹ thuật */}
      <span className="corner -left-[2px] -top-[2px] border-l-2 border-t-2" style={{ borderColor: color }} />
      <span className="corner -right-[2px] -top-[2px] border-r-2 border-t-2" style={{ borderColor: color }} />
      <span className="corner -bottom-[2px] -left-[2px] border-b-2 border-l-2" style={{ borderColor: color }} />
      <span className="corner -bottom-[2px] -right-[2px] border-b-2 border-r-2" style={{ borderColor: color }} />
      <div
        className="absolute -top-7 left-0 flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold backdrop-blur"
        style={{ background: `${color}22`, color, boxShadow: `0 0 10px ${color}55` }}
      >
        {label} · {confidence}%
      </div>
    </div>
  );
}

export default function LiveCamera({ latest }) {
  const videoRef = useRef(null);
  const [cam, setCam] = useState("loading"); // loading | on | off
  const [boxes, setBoxes] = useState([]);

  useEffect(() => {
    let stream;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCam("on");
      } catch {
        setCam("off");
      }
    })();
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);

  // Bounding box "nhảy" nhẹ theo người được nhận diện gần nhất.
  useEffect(() => {
    if (!latest) return;
    setBoxes([
      {
        id: latest.id,
        box: { x: 30 + Math.random() * 12, y: 20 + Math.random() * 10, w: 30, h: 42 },
        label: latest.known ? latest.name.split(" ").slice(-1)[0] : "UNKNOWN",
        confidence: latest.confidence,
        danger: !latest.known,
      },
    ]);
  }, [latest]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-800 bg-black/60 ring-1 ring-inset ring-[#00F0FF]/15">
      {/* Thanh trạng thái trên cùng */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3">
        <div className="flex items-center gap-2 rounded-lg bg-black/50 px-2.5 py-1 backdrop-blur">
          <Radio className="h-3.5 w-3.5 text-[#FF3B30] animate-blink" />
          <span className="text-[11px] font-bold tracking-wider text-[#FF3B30]">LIVE</span>
          <span className="text-[11px] text-gray-400">· Cổng chính · CAM-01</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-black/50 px-2.5 py-1 text-[11px] text-[#00F0FF] backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF] animate-pulse-glow" />
          Đang quét...
        </div>
      </div>

      {/* Khung hình */}
      <div className="relative aspect-video w-full">
        <video ref={videoRef} muted playsInline className="h-full w-full object-cover opacity-90" />

        {/* Lớp lưới + tối góc */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.55))]" />

        {/* Trạng thái không có camera */}
        {cam !== "on" && (
          <div className="absolute inset-0 grid place-items-center bg-[#0B0F19]">
            <div className="flex flex-col items-center gap-3 text-gray-500">
              {cam === "loading" ? (
                <><Video className="h-10 w-10 animate-pulse text-[#00F0FF]" /><p className="text-sm">Đang kết nối camera...</p></>
              ) : (
                <><VideoOff className="h-10 w-10 text-[#FF3B30]" /><p className="text-sm">Không truy cập được camera (cần HTTPS/quyền)</p></>
              )}
            </div>
          </div>
        )}

        {/* Vạch quét */}
        {cam === "on" && (
          <div className="pointer-events-none absolute inset-x-0 z-[5] h-[2px] bg-gradient-to-r from-transparent via-[#00F0FF] to-transparent animate-scanline shadow-[0_0_14px_#00F0FF]" />
        )}

        {/* Bounding boxes */}
        {cam === "on" && boxes.map((b) => (
          <FaceBox key={b.id} box={b.box} label={b.label} confidence={b.confidence} danger={b.danger} />
        ))}
      </div>

      {/* Thanh dưới */}
      <div className="flex items-center justify-between border-t border-gray-800 bg-white/[0.03] px-3 py-2">
        <div className="flex items-center gap-4 text-[11px] text-gray-400">
          <span>FPS <span className="font-mono text-[#00F0FF]">28</span></span>
          <span>Độ trễ <span className="font-mono text-[#00F0FF]">42ms</span></span>
          <span className="hidden sm:inline">Model <span className="font-mono text-gray-300">ArcFace-R50</span></span>
        </div>
        <button className="grid h-7 w-7 place-items-center rounded-md border border-gray-800 bg-white/5 text-gray-300 hover:text-[#00F0FF]">
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
