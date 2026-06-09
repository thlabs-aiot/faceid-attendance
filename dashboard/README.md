# FaceID Dashboard — Control Center

Dashboard giám sát điểm danh nhận diện khuôn mặt theo thời gian thực.
React + Vite + Tailwind CSS v4, dark mode hi-tech, glassmorphism, responsive mobile-first.

## Tính năng UI
- **Camera trực tiếp** với khung nhận diện (bounding box) phát sáng neon + hiệu ứng quét.
- **4 thẻ thống kê**: Tổng nhân sự dự kiến · Có mặt · Vắng mặt · Cảnh báo/Lạ.
- **Bảng điểm danh trực tiếp**: ảnh, tên, giờ vào, độ tin cậy (%), khu vực, trạng thái.
- **Lượt quét gần đây**: dải 5 lượt quét thành công mới nhất (cuộn ngang trên mobile, dọc trên desktop).
- Mô phỏng dữ liệu realtime (sẽ thay bằng API thật).

## Responsive
| Thiết bị | Bố cục |
|---|---|
| < 768px (mobile) | 1 cột, thẻ xếp dọc, menu hamburger + tab bar dưới đáy |
| 768–1024px (tablet) | lưới 2 cột, tab bar dưới |
| ≥ 1024px (desktop) | Bento 3–4 cột, sidebar trái cố định |

## Chạy
```bash
cd dashboard
npm install
npm run dev      # http://localhost:5173
npm run build    # build production -> dist/
```

## Kết nối backend thật (bước sau)
Hiện dùng dữ liệu mẫu trong `src/data/mock.js`. Để dùng dữ liệu thật:
- Thay vòng lặp mô phỏng trong `src/App.jsx` bằng `fetch`/WebSocket tới API
  (`/api/attendance/logs` đã có sẵn ở backend FastAPI).
- Camera trực tiếp có thể là luồng từ Jetson (WebRTC/RTSP→HLS) thay cho webcam.

## Đóng gói thành APK Android
UI này chạy hoàn hảo trên trình duyệt Android. Để có file APK cài đặt:

**Cách 1 — Capacitor (khuyên dùng, ra app native thật):**
```bash
npm install @capacitor/core @capacitor/android
npx cap init "FaceID" "com.eyetech.faceid" --web-dir=dist
npm run build
npx cap add android
npx cap open android      # mở Android Studio -> Build APK
```
Capacitor cho phép truy cập camera/GPS native, gửi thông báo, chạy nền.

**Cách 2 — TWA (Trusted Web Activity):** đóng gói PWA thành APK qua Bubblewrap.
Nhẹ hơn nhưng phụ thuộc trình duyệt.
