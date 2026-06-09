// Dữ liệu mẫu cho dashboard (sẽ thay bằng API thật ở bước sau).
export const ZONES = ["Cổng chính", "Xưởng A", "Xưởng B", "Văn phòng", "Kho"];

const NAMES = [
  "Nguyễn Văn An", "Trần Thị Bình", "Lê Hoàng Cường", "Phạm Thu Dung",
  "Vũ Minh Đức", "Hoàng Thị En", "Đặng Quốc Phong", "Bùi Thị Giang",
  "Đỗ Văn Hùng", "Ngô Thị Hoa", "Dương Mạnh Khôi", "Lý Thị Lan",
];

let _id = 100;
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function makeScan(known = true) {
  const name = known ? pick(NAMES) : "Người lạ";
  const now = new Date();
  return {
    id: ++_id,
    name,
    code: known ? "NV" + String(Math.floor(Math.random() * 900) + 100) : "—",
    time: now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    confidence: known
      ? Math.round((0.86 + Math.random() * 0.13) * 1000) / 10
      : Math.round((0.2 + Math.random() * 0.25) * 1000) / 10,
    zone: pick(ZONES),
    status: known ? "Hợp lệ" : "Cảnh báo",
    known,
  };
}

export const INITIAL_SCANS = Array.from({ length: 8 }, (_, i) => {
  const s = makeScan(i !== 2); // 1 cảnh báo cho sinh động
  return s;
});

export const STATS = {
  expected: 124,
  present: 86,
  absent: 38,
  alerts: 3,
};
