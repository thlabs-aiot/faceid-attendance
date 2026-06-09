"""Cấu hình ứng dụng. Có thể override bằng biến môi trường."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent      # .../backend
DATA_DIR = BASE_DIR / "data"
IMAGE_DIR = DATA_DIR / "images"
FRONTEND_DIR = BASE_DIR.parent / "frontend"

DATA_DIR.mkdir(parents=True, exist_ok=True)
IMAGE_DIR.mkdir(parents=True, exist_ok=True)

# Database (SQLite cho bản chạy local)
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATA_DIR / 'attendance.db'}")

# Model nhận diện
FACE_MODEL_NAME = os.getenv("FACE_MODEL_NAME", "buffalo_l")
DET_SIZE = (640, 640)

# Ngưỡng nhận diện (cosine similarity của embedding đã chuẩn hoá L2)
# >= ngưỡng này thì coi là cùng một người. Tinh chỉnh theo thực tế.
RECOGNITION_THRESHOLD = float(os.getenv("RECOGNITION_THRESHOLD", "0.45"))

# Đăng nhập đơn giản cho bản local (giai đoạn 1).
# Giai đoạn sau sẽ thay bằng tài khoản từng người + JWT.
APP_USERNAME = os.getenv("APP_USERNAME", "admin")
APP_PASSWORD = os.getenv("APP_PASSWORD", "123456")
SECRET_KEY = os.getenv("SECRET_KEY", "doi-secret-key-nay-truoc-khi-trien-khai-that")

# Geofencing (tùy chọn). Nếu bật, chỉ chấp nhận điểm danh trong bán kính cho phép.
GEOFENCE_ENABLED = os.getenv("GEOFENCE_ENABLED", "false").lower() == "true"
GEOFENCE_LAT = float(os.getenv("GEOFENCE_LAT", "0"))
GEOFENCE_LNG = float(os.getenv("GEOFENCE_LNG", "0"))
GEOFENCE_RADIUS_M = float(os.getenv("GEOFENCE_RADIUS_M", "200"))

# Chống chấm trùng: cùng một người trong vòng N giây chỉ tính 1 lần.
DUPLICATE_COOLDOWN_SEC = int(os.getenv("DUPLICATE_COOLDOWN_SEC", "60"))
