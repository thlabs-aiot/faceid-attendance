"""Đăng nhập kiểm tra trong CSDL.

Token = username:role:HMAC-SHA256(username:role, SECRET_KEY)
"""
import hashlib
import hmac
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .. import config
from ..database import get_db
from ..models import User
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
