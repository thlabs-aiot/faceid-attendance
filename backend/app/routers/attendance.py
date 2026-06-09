"""Điểm danh: nhận ảnh -> nhận diện -> ghi log chấm công."""
import json
import math
import uuid
from datetime import datetime, timedelta
from typing import Optional

import numpy as np
from fastapi import APIRouter, Depends, Form, UploadFile, File, HTTPException
from sqlalchemy.orm import Session

from .. import config, face_engine
from ..database import get_db
from ..models import Employee, FaceEmbedding, AttendanceLog
from ..schemas import RecognizeResponse, EmployeeOut
from .auth import require_auth

router = APIRouter(prefix="/api/attendance", tags=["attendance"])


def _haversine_m(lat1, lng1, lat2, lng2) -> float:
    R = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _best_match(db: Session, probe: np.ndarray):
    """Tìm nhân viên có embedding gần nhất với ảnh đầu vào."""
    rows = db.query(FaceEmbedding).all()
    if not rows:
        return None, 0.0
    best_emp_id, best_sim = None, -1.0
    for r in rows:
        vec = np.asarray(json.loads(r.vector), dtype=np.float32)
        sim = face_engine.cosine_similarity(probe, vec)
        if sim > best_sim:
            best_sim = sim
            best_emp_id = r.employee_id
    return best_emp_id, best_sim


@router.post("/recognize", response_model=RecognizeResponse)
async def recognize(
    image: UploadFile = File(...),
    location: str = Form(""),
    gps_lat: Optional[float] = Form(None),
    gps_lng: Optional[float] = Form(None),
    source: str = Form("web"),
    db: Session = Depends(get_db),
    _user_info: dict = Depends(require_auth),
):
    content = await image.read()
    face = face_engine.detect_largest_face(content)
    if face is None:
        return RecognizeResponse(matched=False, message="Không thấy khuôn mặt. "
                                 "Hãy đưa mặt vào khung và chụp lại.")

    # Geofencing (tùy chọn)
    if config.GEOFENCE_ENABLED and gps_lat is not None and gps_lng is not None:
        dist = _haversine_m(gps_lat, gps_lng, config.GEOFENCE_LAT, config.GEOFENCE_LNG)
        if dist > config.GEOFENCE_RADIUS_M:
            return RecognizeResponse(matched=False,
                message=f"Ngoài khu vực cho phép (cách {int(dist)}m). Không thể điểm danh.")

    emp_id, sim = _best_match(db, face.embedding)
    if emp_id is None or sim < config.RECOGNITION_THRESHOLD:
        return RecognizeResponse(matched=False, confidence=round(sim, 3),
            message="Không nhận ra khuôn mặt. Có thể bạn chưa đăng ký.")

    emp = db.query(Employee).get(emp_id)

    # Chống chấm trùng trong khoảng cooldown
    since = datetime.utcnow() - timedelta(seconds=config.DUPLICATE_COOLDOWN_SEC)
    recent = (db.query(AttendanceLog)
              .filter(AttendanceLog.employee_id == emp_id,
                      AttendanceLog.timestamp >= since)
              .first())

    # Lưu ảnh điểm danh
    fname = f"att_{emp.employee_code}_{uuid.uuid4().hex[:8]}.jpg"
    with open(config.IMAGE_DIR / fname, "wb") as f:
        f.write(content)

    now = datetime.utcnow()
    if recent is None:
        log = AttendanceLog(
            employee_id=emp_id, timestamp=now, source=source,
            confidence=float(sim), location=location,
            gps_lat=gps_lat, gps_lng=gps_lng, image_path=fname,
        )
        db.add(log)
        db.commit()
        msg = f"Điểm danh thành công: {emp.full_name}"
    else:
        msg = f"{emp.full_name} đã điểm danh gần đây (trong {config.DUPLICATE_COOLDOWN_SEC}s)."

    return RecognizeResponse(
        matched=True,
        employee=EmployeeOut(id=emp.id, employee_code=emp.employee_code,
                             full_name=emp.full_name, department=emp.department,
                             job_title=emp.job_title,
                             embedding_count=len(emp.embeddings)),
        confidence=round(float(sim), 3), timestamp=now,
        location=location, message=msg,
    )


@router.get("/logs")
def logs(limit: int = 50, db: Session = Depends(get_db), _user_info: dict = Depends(require_auth)):
    rows = (db.query(AttendanceLog)
            .order_by(AttendanceLog.timestamp.desc()).limit(limit).all())
    out = []
    for r in rows:
        emp = db.query(Employee).get(r.employee_id) if r.employee_id else None
        out.append({
            "id": r.id,
            "full_name": emp.full_name if emp else "?",
            "employee_code": emp.employee_code if emp else "?",
            "timestamp": r.timestamp.isoformat(),
            "source": r.source,
            "location": r.location,
            "gps_lat": r.gps_lat,
            "gps_lng": r.gps_lng,
            "confidence": r.confidence,
            "image_url": f"/media/{r.image_path}" if r.image_path else None,
        })
    return out

@router.get("/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db), _admin: dict = Depends(require_auth)):
    from datetime import datetime
    
    total_emps = db.query(Employee).count()
    
    today = datetime.utcnow().date()
    # Danh sách NV điểm danh hôm nay
    logs_today = db.query(AttendanceLog).filter(AttendanceLog.timestamp >= datetime(today.year, today.month, today.day)).all()
    present_emps = len(set(log.employee_id for log in logs_today if log.employee_id))
    
    # 5 logs gần nhất
    recent_logs = logs(limit=5, db=db, _user_info=_admin)
    
    return {
        "total_employees": total_emps,
        "present_today": present_emps,
        "absent_today": total_emps - present_emps,
        "recent_logs": recent_logs
    }
