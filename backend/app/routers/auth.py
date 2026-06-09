"""Đăng nhập kiểm tra trong CSDL.

Token = username:role:HMAC-SHA256(username:role, SECRET_KEY)
"""
import hashlib
import hmac
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Form, UploadFile, File
from sqlalchemy.orm import Session
import json
import uuid
from typing import Optional, List
from datetime import datetime

from .. import config, face_engine
from ..database import get_db
from ..models import User, Employee, FaceEmbedding
from ..schemas import LoginRequest, LoginResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _make_token(username: str, role: str) -> str:
    payload = f"{username}:{role}"
    sig = hmac.new(config.SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}:{sig}"


@router.post("/login", response_model=LoginResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    pwd_hash = hashlib.sha256(req.password.encode()).hexdigest()
    user = db.query(User).filter(User.username == req.username, User.password_hash == pwd_hash).first()
    if not user:
        raise HTTPException(status_code=401, detail="Sai tài khoản hoặc mật khẩu")
    return LoginResponse(token=_make_token(user.username, user.role), username=user.username, role=user.role)

@router.post("/register")
async def register(
    username: str = Form(...),
    password: str = Form(...),
    employee_code: str = Form(...),
    full_name: str = Form(...),
    department: Optional[str] = Form(""),
    angles: str = Form("[]"),
    images: List[UploadFile] = File(...),
    db: Session = Depends(get_db)
):
    if not images:
        raise HTTPException(400, "Cần ít nhất một ảnh khuôn mặt")
    
    # Kiểm tra username trùng
    if db.query(User).filter_by(username=username).first():
        raise HTTPException(400, "Tên đăng nhập đã tồn tại")

    try:
        angle_labels = json.loads(angles)
    except json.JSONDecodeError:
        angle_labels = []

    # Tìm hoặc tạo nhân viên theo mã NV
    emp = db.query(Employee).filter_by(employee_code=employee_code).first()
    if emp is None:
        emp = Employee(employee_code=employee_code, full_name=full_name, department=department)
        db.add(emp)
        db.flush()
    else:
        # Xóa face cũ nếu cập nhật
        emp.full_name = full_name
        emp.department = department
        for old in list(emp.embeddings):
            db.delete(old)
        db.flush()

    saved = 0
    for idx, up in enumerate(images):
        content = await up.read()
        face = face_engine.detect_largest_face(content)
        if face is None: continue
        
        fname = f"{employee_code}_{uuid.uuid4().hex[:8]}.jpg"
        fpath = config.IMAGE_DIR / fname
        with open(fpath, "wb") as f:
            f.write(content)

        label = angle_labels[idx] if idx < len(angle_labels) else f"img{idx}"
        db.add(FaceEmbedding(
            employee_id=emp.id,
            vector=json.dumps(face.embedding.tolist()),
            angle=str(label),
            image_path=str(fname)
        ))
        saved += 1

    if saved == 0:
        db.rollback()
        raise HTTPException(422, "Không phát hiện được khuôn mặt. Hãy chụp rõ mặt hơn.")

    # Tạo tài khoản User
    pwd_hash = hashlib.sha256(password.encode()).hexdigest()
    user = User(username=username, password_hash=pwd_hash, role="employee", employee_id=emp.id)
    db.add(user)
    db.commit()

    return {"success": True, "message": f"Đăng ký thành công {username} với {saved} góc mặt!"}


def require_auth(authorization: str = Header(default="")) -> dict:
    """Dependency: kiểm tra token hợp lệ, trả về {username, role}."""
    token = authorization.replace("Bearer ", "").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Chưa đăng nhập")
    
    parts = token.split(":")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Token không hợp lệ")
        
    username, role, sig = parts
    expected = _make_token(username, role)
    if not hmac.compare_digest(token, expected):
        raise HTTPException(status_code=401, detail="Token sai hoặc đã bị giả mạo")
        
    return {"username": username, "role": role}

def require_admin(user_info: dict = Depends(require_auth)) -> dict:
    if user_info["role"] != "admin":
        raise HTTPException(status_code=403, detail="Cần quyền quản trị viên")
    return user_info
