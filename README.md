# Hệ thống điểm danh khuôn mặt — Web App (Giai đoạn 1)

Ứng dụng web chạy trên điện thoại + server xử lý nhận diện khuôn mặt chạy local.

## Tính năng hiện có
- **Đăng nhập** (đơn giản, 1 tài khoản dùng chung — sẽ nâng cấp sau).
- **Đăng ký khuôn mặt**: nhập thông tin (Mã NV, Họ tên, Phòng/Tổ, Công việc) + quét **5 góc mặt**.
- **Chụp & điểm danh**: chụp ảnh → server nhận diện → ghi chấm công kèm **địa điểm, GPS, giờ server**.
- **Lịch sử điểm danh**.
- Chống chấm trùng (cooldown), geofencing tùy chọn.

## Công nghệ
- Backend: FastAPI + SQLite + InsightFace (SCRFD detect + ArcFace embedding 512-D).
- Frontend: HTML/JS thuần (mobile-first), camera qua `getUserMedia`.

## Cách chạy
1. Nhấp đúp `start_server.bat` (hoặc chạy lệnh dưới).
2. Mở trình duyệt: http://localhost:8000
3. Đăng nhập: **admin / 123456**

```bash
# Chạy thủ công
.venv\Scripts\activate
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## Test trên điện thoại (cùng wifi) — DÙNG HTTPS
Camera của trình duyệt **chỉ hoạt động trên HTTPS hoặc localhost**. Trên điện thoại
qua IP LAN bằng `http://` sẽ chỉ thấy **khung đen** (camera bị chặn).

Cách chạy đúng:
1. Chạy **`start_server_https.bat`** (đã kèm chứng chỉ tự ký trong `backend/certs/`).
2. Trên điện thoại (cùng wifi) mở: **https://192.168.1.68:8000**
3. Trình duyệt cảnh báo "không an toàn" → bấm **Nâng cao/Advanced → Tiếp tục/Proceed**.
4. Cho phép quyền **Camera** khi được hỏi → camera hiển thị bình thường.

> Chứng chỉ gắn với IP `192.168.1.68`. Nếu IP máy đổi, tạo lại chứng chỉ:
> ```
> openssl req -x509 -newkey rsa:2048 -nodes -keyout backend/certs/key.pem \
>   -out backend/certs/cert.pem -days 825 -subj "/CN=<IP-MOI>" \
>   -addext "subjectAltName=IP:<IP-MOI>,IP:127.0.0.1,DNS:localhost"
> ```

## Cấu hình (biến môi trường, tùy chọn)
| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `APP_USERNAME` / `APP_PASSWORD` | admin / 123456 | Tài khoản đăng nhập |
| `RECOGNITION_THRESHOLD` | 0.45 | Ngưỡng cosine để khớp mặt |
| `DUPLICATE_COOLDOWN_SEC` | 60 | Chống chấm trùng (giây) |
| `GEOFENCE_ENABLED` | false | Bật giới hạn khu vực điểm danh |
| `GEOFENCE_LAT/LNG/RADIUS_M` | 0/0/200 | Tâm + bán kính khu vực (m) |

## Chưa có (giai đoạn sau)
- Chống giả mạo (ảnh/màn hình điện thoại) — anti-spoofing.
- Tài khoản từng người + JWT, phân quyền admin.
- Bản chạy realtime trên Jetson.
- Quản lý ca làm, báo cáo nâng cao, xuất Excel.
