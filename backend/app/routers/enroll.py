"""Đăng ký khuôn mặt: nhập thông tin + nhiều ảnh đa góc."""
import json
import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, Form, UploadFile, File, HTTPException
from sqlalchemy.orm import Session

from .. import config, face_engine
from ..database import get_db
from ..models import Employee, FaceEmbedding
from ..schemas import EnrollResponse, EmployeeOut
from .auth import require_auth, require_admin

router = APIRouter(prefix="/api/enroll", tags=["enroll"])


def _employee_out(emp: Employee) -> EmployeeOut:
    return EmployeeOut(
        id=emp.id, employee_code=emp.employee_code, full_name=emp.full_name,
        department=emp.department, job_title=emp.job_title,
        embedding_count=len(emp.embeddings),
    )


@router.post("", response_model=EnrollResponse)
async def enroll(
    employee_code: str = Form(...),
    full_name: str = Form(...),
    department: Optional[str] = Form(""),
    job_title: Optional[str] = Form(""),
    angles: str = Form("[]"),            # JSON list nhãn góc, song song với images
    images: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
):
    if not images:
        raise HTTPException(400, "Cần ít nhất một ảnh khuôn mặt")

    try:
        angle_labels = json.loads(angles)
    except json.JSONDecodeError:
        angle_labels = []

    # Tìm hoặc tạo nhân viên theo mã NV
    emp = db.query(Employee).filter_by(employee_code=employee_code).first()
    if emp is None:
        emp = Employee(employee_code=employee_code, full_name=full_name,
                       department=department, job_title=job_title)
        db.add(emp)
        db.flush()
    else:
        # Cập nhật thông tin + đăng ký lại: xoá embedding cũ
        emp.full_name = full_name
        emp.department = department
        emp.job_title = job_title
        for old in list(emp.embeddings):
            db.delete(old)
        db.flush()

    saved = 0
    skipped = 0
    for idx, up in enumerate(images):
        content = await up.read()
        face = face_engine.detect_largest_face(content)
        if face is None:
            skipped += 1
            continue

        fname = f"{employee_code}_{uuid.uuid4().hex[:8]}.jpg"
        fpath = config.IMAGE_DIR / fname
        with open(fpath, "wb") as f:
            f.write(content)

        label = angle_labels[idx] if idx < len(angle_labels) else f"img{idx}"
        db.add(FaceEmbedding(
            employee_id=emp.id,
            vector=json.dumps(face.embedding.tolist()),
            angle=str(label),
            image_path=str(fname),
        ))
        saved += 1

    if saved == 0:
        db.rollback()
        raise HTTPException(422, "Không phát hiện được khuôn mặt trong ảnh nào. "
                                 "Hãy chụp rõ mặt, đủ sáng.")

    db.commit()
    db.refresh(emp)
    msg = f"Đăng ký thành công {saved} góc mặt."
    if skipped:
        msg += f" ({skipped} ảnh bị bỏ qua do không thấy mặt.)"
    return EnrollResponse(success=True, employee=_employee_out(emp),
                          captured_angles=saved, message=msg)


@router.get("/employees", response_model=list[EmployeeOut])
def list_employees(db: Session = Depends(get_db), _admin: dict = Depends(require_admin)):
    emps = db.query(Employee).order_by(Employee.created_at.desc()).all()
    return [_employee_out(e) for e in emps]
