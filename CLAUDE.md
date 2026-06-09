# CLAUDE.md — Tài liệu bàn giao dự án

> File này dành cho phiên Claude **tiếp theo** đọc để hiểu toàn bộ dự án và phát triển tiếp.
> Claude Code tự động nạp file này mỗi phiên. Cập nhật nó khi có thay đổi lớn.
> Ngôn ngữ làm việc với người dùng: **Tiếng Việt**.

---

## 1. Mục tiêu dự án

Hệ thống **điểm danh nhận diện khuôn mặt** cho công nhân, gồm 2 hướng dùng:

1. **Điểm danh từ xa** trên điện thoại (web + app Android): công nhân chụp ảnh → server nhận diện → chấm công, kèm **địa điểm, GPS, thời gian thật**.
2. **(Kế hoạch tương lai)** Nhận diện realtime trên **Jetson** tại cổng: người đi qua camera tự nhận diện. *Chưa làm.*

Yêu cầu cốt lõi người dùng đã nêu:
- Đăng ký khuôn mặt = quét **nhiều góc mặt** (thẳng/trái/phải/lên/xuống).
- Điểm danh = chụp ảnh thấy **cả khung cảnh xung quanh**, **đóng dấu chìm** thời gian + GPS, lưu lịch sử + gửi server.
- **Chống giả mạo** (ảnh/màn hình điện thoại) — *chưa làm, là Giai đoạn 3.*
- Giao diện **đơn giản, dễ dùng cho công nhân**.

---

## 2. Ba thành phần & trạng thái

| Thành phần | Thư mục | Công nghệ | Trạng thái |
|---|---|---|---|
| **Backend nhận diện** | `backend/` | FastAPI + SQLite + InsightFace (ArcFace) | ✅ THẬT, đã test |
| **Web app công nhân** | `frontend/` | HTML/JS thuần (vanilla) | ✅ THẬT, chạy được (cần HTTPS cho camera) |
| **Dashboard + App Android** | `dashboard/` | React + Vite + Tailwind v4 + Capacitor | ✅ Điểm danh/Đăng ký/Lịch sử THẬT; tab "Tổng quan" là DỮ LIỆU MẪU |

**Lưu ý quan trọng:** Tab "Tổng quan" (DashboardView) trong app vẫn dùng **dữ liệu random mô phỏng** (`dashboard/src/data/mock.js`), có banner ⓘ ghi rõ. Các tab Điểm danh / Đăng ký / Lịch sử / Cài đặt đã nối **backend thật**.

---

## 3. Tech stack & CÁC BẪY MÔI TRƯỜNG (đọc kỹ để không vấp lại)

Môi trường: **Windows 11**, Python **3.13**, Node **24**, shell mặc định PowerShell (có Git Bash).

### Backend (Python)
- venv ở `.venv/` (gốc dự án). Chạy bằng `.venv/Scripts/python.exe`.
- **`onnxruntime` PHẢI ghim `==1.20.1`**. Bản mới (1.26) lỗi `DLL load failed` vì VC++ Redistributable trên máy là 14.28, không đủ. 1.20.1 chạy tốt.
- **`insightface==1.0.1`** cài được trên Py3.13 không cần biên dịch. Model `buffalo_l` tự tải về `C:\Users\TAN\.insightface\models\` (SCRFD detect + ArcFace w600k_r50, embedding 512-D đã chuẩn hoá L2).
- **Console Windows = cp1252**: `print()` tiếng Việt gây `UnicodeEncodeError`. Khi chạy server/script phải đặt **`PYTHONIOENCODING=utf-8`** (đã làm trong các lệnh chạy). Code trong `main.py` đã đổi print sang ASCII.
- Ảnh crop quá sát mặt (vd `Tom_Hanks_54745.png` của insightface) SCRFD **không detect được** — khi test dùng `t1.jpg` (ảnh nhóm) và crop có pad.

### Frontend web (`frontend/`)
- Camera trình duyệt chỉ chạy ở **secure context (HTTPS/localhost)**. Trên điện thoại qua IP LAN bằng `http://` → camera bị chặn (khung đen).
- Đã tạo chứng chỉ tự ký ở `backend/certs/` (key.pem, cert.pem) gắn IP `192.168.1.68`. Chạy HTTPS bằng `start_server_https.bat`.
- Tạo cert bằng openssl trong Git Bash phải đặt **`MSYS_NO_PATHCONV=1`** (nếu không `/CN=...` bị biến thành đường dẫn Windows).

### Dashboard / Android (`dashboard/`)
- Tailwind **v4** (dùng `@tailwindcss/vite`, `@import "tailwindcss"` trong `src/index.css`). Màu neon dùng giá trị tuỳ ý `[#00F0FF]`, `[#0057FF]`, đỏ `[#FF3B30]`, nền `#0B0F19`.
- Capacitor **6.x** (`@capacitor/core|cli|android@^6.2`, `@capacitor/camera@^6.1`, `@capacitor/geolocation@^6.1`).
- `capacitor.config.json`: `androidScheme: "http"` + `cleartext: true` → cho phép app gọi **server LAN qua HTTP** (vd `http://192.168.1.68:8000`) và để origin `http://localhost` được coi là secure context (getUserMedia chạy được trong WebView).
- `@capacitor/camera` tự thêm quyền `CAMERA` vào AndroidManifest khi build.

---

## 4. Cấu trúc thư mục

```
diem_danh_tu_xa/
├── CLAUDE.md                    ← file này
├── README.md
├── start_server.bat            ← chạy backend HTTP (cổng 8000)
├── start_server_https.bat      ← chạy backend HTTPS (cho camera trên web/điện thoại)
├── .github/workflows/build-apk.yml   ← CI build APK trên GitHub Actions
├── .venv/                      ← Python venv (gitignore)
│
├── backend/
│   ├── requirements.txt
│   ├── certs/                  ← cert tự ký (gitignore — KHÔNG commit khoá)
│   ├── data/                   ← SQLite + ảnh (gitignore)
│   │   ├── attendance.db
│   │   └── images/
│   └── app/
│       ├── main.py             ← FastAPI app, mount /api, /media, / (web)
│       ├── config.py           ← cấu hình (ngưỡng, geofence, mật khẩu, cooldown)
│       ├── database.py         ← SQLAlchemy + SQLite
│       ├── models.py           ← Employee, FaceEmbedding, AttendanceLog
│       ├── schemas.py          ← Pydantic response
│       ├── face_engine.py      ← wrapper InsightFace (singleton, detect_largest_face)
│       └── routers/
│           ├── auth.py         ← login (HMAC token), require_auth
│           ├── enroll.py       ← POST /api/enroll
│           └── attendance.py   ← POST /api/attendance/recognize, GET /logs
│
├── frontend/                   ← web app công nhân (vanilla)
│   ├── index.html (login+menu), enroll.html, attendance.html, logs.html
│   ├── css/style.css
│   └── js/common.js
│
└── dashboard/                  ← React app → đóng gói APK Android
    ├── capacitor.config.json
    ├── package.json
    ├── .claude/launch.json     ← cấu hình preview ("dashboard", cổng 5173)
    └── src/
        ├── App.jsx             ← router theo tab (active state)
        ├── index.css           ← theme + animation (scanline, glow, slide-in)
        ├── lib/
        │   ├── api.js          ← gọi backend (URL cấu hình được, token, login/recognize/enroll/fetchLogs)
        │   ├── capture.js      ← capturePhoto (native getPhoto/file), getGps, ensurePermissions
        │   └── avatar.js       ← avatar SVG chữ cái (offline)
        ├── data/mock.js        ← DỮ LIỆU MẪU cho tab Tổng quan
        ├── components/
        │   ├── CameraView.jsx  ← camera live LỚN + tracking (FaceDetector) + dấu chìm  ★ quan trọng
        │   ├── Sidebar.jsx (export NAV), TopBar.jsx, BottomTabs.jsx
        │   ├── StatCard.jsx, LiveCamera.jsx, RecentScans.jsx, AttendanceTable.jsx (dùng cho dashboard mẫu)
        └── views/
            ├── AttendanceView.jsx  ← điểm danh THẬT (CameraView + watermark → recognize)
            ├── EnrollView.jsx      ← đăng ký THẬT (form + CameraView nhiều góc → enroll)
            ├── HistoryView.jsx     ← lịch sử THẬT (fetchLogs, hiện ảnh từ /media)
            ├── SettingsView.jsx    ← địa chỉ server + đăng nhập
            └── DashboardView.jsx   ← tab Tổng quan (DỮ LIỆU MẪU)
```

---

## 5. Cách chạy

### Backend (bắt buộc để app hoạt động thật)
```bat
start_server.bat                  :: HTTP, http://0.0.0.0:8000
:: hoặc HTTPS cho camera trên web:
start_server_https.bat            :: https://192.168.1.68:8000
```
Đăng nhập mặc định: **admin / 123456** (đổi qua biến môi trường `APP_USERNAME`/`APP_PASSWORD` hoặc `config.py`).

### Dashboard dev (xem nhanh trên máy)
```bash
cd dashboard && npm install && npm run dev   # http://localhost:5173
```
Có thể dùng tool preview của Claude: `.claude/launch.json` đã cấu hình sẵn server tên `dashboard`.

### Build APK (trên cloud, KHÔNG cài SDK ở máy)
Push lên GitHub → workflow `.github/workflows/build-apk.yml` tự build → tải APK ở tab **Actions → Artifacts** (`FaceID-Attendance-debug-apk`).
- Repo: **https://github.com/thlabs-aiot/faceid-attendance**
- Runner: ubuntu + JDK 17 + Android SDK + Capacitor. Build `app-debug.apk` (debug, cài trực tiếp được).
- Người dùng push bằng `git push origin main` (đã có remote `origin`, dùng GitHub Credential Manager/PAT).

### Dùng app trên điện thoại
1. Bật `start_server.bat` trên máy tính.
2. Điện thoại **cùng wifi**. Cài APK.
3. App → tab **Cài đặt** → địa chỉ `http://192.168.1.68:8000` → **Kiểm tra** (phải xanh) → **Đăng nhập** (admin/123456).
4. **Đăng ký** khuôn mặt người mới → **Điểm danh**.

> Nếu IP máy đổi: sửa trong tab Cài đặt của app; tạo lại cert nếu dùng HTTPS web (xem README).

---

## 6. API backend

| Method | Path | Mô tả | Auth |
|---|---|---|---|
| POST | `/api/auth/login` | `{username,password}` → `{token,username}` | không |
| POST | `/api/enroll` | form: employee_code, full_name, department, job_title, angles(JSON), images[] | Bearer |
| POST | `/api/attendance/recognize` | form: image, location, gps_lat, gps_lng, source | Bearer |
| GET | `/api/attendance/logs?limit=` | danh sách log (có `image_url`) | Bearer |
| GET | `/api/health` | `{status:ok}` | không |
| — | `/media/<file>` | ảnh đã chụp | không |
| — | `/` | web app công nhân (frontend/) | — |

Token = `HMAC-SHA256(username, SECRET_KEY)` (đơn giản, 1 tài khoản dùng chung — **cần nâng cấp JWT/đa người dùng sau**).

Nhận diện: cosine similarity embedding đã chuẩn hoá; ngưỡng `RECOGNITION_THRESHOLD=0.45`. Chống chấm trùng `DUPLICATE_COOLDOWN_SEC=60`. Geofencing tắt mặc định (`GEOFENCE_ENABLED`).

---

## 7. Database (SQLite, `backend/data/attendance.db`)

- **employees**: id, employee_code(unique), full_name, department, job_title, created_at
- **face_embeddings**: id, employee_id, vector(JSON 512 float), angle, image_path, created_at
- **attendance_logs**: id, employee_id, timestamp(giờ server UTC), source, confidence, location, gps_lat, gps_lng, liveness_score(chưa dùng), image_path

Đăng ký lại 1 người (cùng employee_code) sẽ **xoá embedding cũ** và lưu lại bộ mới.

---

## 8. Lịch sử phát triển (theo commit)

1. `9a70052` — Khởi tạo: backend FastAPI + ArcFace, web app công nhân (frontend), dashboard React UI (lúc này dữ liệu mẫu), workflow build APK.
2. `6b913f5` — bỏ track settings cá nhân.
3. `4c298d4` — App Android **điểm danh thật**: thêm `lib/api.js`, SettingsView (server URL + login), AttendanceView, HistoryView; route theo tab; bật cleartext.
4. `7a0da2f` — **Đăng ký khuôn mặt** trong app (EnrollView, hàm enroll).
5. `98bd69d` — **CameraView**: camera live lớn + **tracking FaceDetector** + **dấu chìm GPS/thời gian**; lịch sử hiển thị ảnh thật (backend mount `/media`, trả `image_url`).
6. `7024a30` — thêm `CLAUDE.md`.
7. (sau đó) — **PermissionsGate**: bảng xin quyền Camera + Vị trí hiện khi mở app (native), có nút cấp lại quyền trong Cài đặt. Hàm trong `lib/capture.js`: `getPermissionStatus`, `requestAllPermissions`, `isNative`.
8. (sau đó) — **Sửa lỗi quyền Android**: PermissionsGate không hiện hộp thoại xin quyền. Nguyên nhân: thiếu khai báo permissions trong AndroidManifest, catch rỗng nuốt lỗi. Sửa: thêm `plugins` config trong `capacitor.config.json`, inject permissions vào CI workflow, log lỗi chi tiết trong `capture.js`, cải thiện UX PermissionsGate (trạng thái checking, hướng dẫn mở Settings khi bị denied, auto re-check khi quay lại app).

Cả 4 lần build APK trước đều **thành công** (~2 phút/lần).

---

## 9. Hạn chế đã biết / nợ kỹ thuật

- **Chống giả mạo (anti-spoofing): CHƯA CÓ.** Hiện giơ ảnh/màn hình vẫn qua được. Đây là việc quan trọng tiếp theo (Silent-Face/MiniFASNet + liveness chủ động).
- **Tracking khuôn mặt** dựa vào `window.FaceDetector` — không phải máy Android nào cũng có. Máy không hỗ trợ vẫn chụp/nhận diện được, chỉ thiếu khung bám mặt. Muốn chắc chắn mọi máy → nhúng ML (mediapipe/tfjs, nặng hơn).
- **Auth đơn giản**: 1 tài khoản chung, token không hết hạn. Cần JWT + tài khoản từng người + phân quyền admin/công nhân.
- **Tab Tổng quan** vẫn là dữ liệu mẫu — chưa nối số liệu thật từ DB.
- **APK là bản debug**, chưa ký release (chưa lên được CH Play).
- **Backend chạy local/LAN**, chưa deploy. Giờ lưu UTC, hiển thị client đổi sang giờ VN.
- **Jetson realtime**: chưa bắt đầu.

---

## 10. Bước tiếp theo gợi ý (ưu tiên từ trên xuống)

1. **Chống giả mạo (anti-spoofing)** — tích hợp model liveness vào backend `/recognize` (trả `liveness_score`, chặn nếu giả). Là yêu cầu gốc của người dùng.
2. **Nối tab Tổng quan với số liệu thật** (đếm từ DB: tổng NV, có mặt hôm nay, vắng, cảnh báo; bảng + recent từ `/logs`).
3. **Nâng cấp auth**: JWT, tài khoản từng người, phân quyền.
4. **Quản lý ca làm + báo cáo** (giờ vào/ra, đi muộn, xuất Excel).
5. **Ký APK release** để phát hành.
6. **Jetson**: pipeline realtime (SCRFD+ArcFace→TensorRT) dùng chung DB embedding.

---

## 11. Quy ước khi làm việc

- Sau khi sửa code dashboard: `cd dashboard && npm run build` để chắc không lỗi; dùng tool preview chụp màn hình kiểm tra (server preview tên `dashboard`, cổng 5173).
- Sau khi sửa backend: chạy lại server với `PYTHONIOENCODING=utf-8`; có thể test bằng script kiểu `backend/test_e2e.py` (login→enroll→recognize, dùng ảnh `t1.jpg` của insightface, crop có pad).
- Muốn build APK mới: commit + `git push origin main` → đợi Actions → tải artifact. **Đừng** tự nhập token/đăng nhập GitHub thay người dùng.
- Dọn dữ liệu test trước khi giao: xoá `backend/data/attendance.db` và `backend/data/images/*`.
- Commit message kết thúc bằng dòng: `Co-Authored-By: Claude ...` nếu người dùng yêu cầu commit.
