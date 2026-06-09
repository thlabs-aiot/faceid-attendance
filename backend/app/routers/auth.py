"""Đăng nhập đơn giản cho bản local (giai đoạn 1).

Token = HMAC-SHA256(username, SECRET_KEY). Không cần lưu session.
Giai đoạn sau sẽ thay bằng tài khoản từng người + JWT có hạn.
"""
import hashlib
import hmac

from fastapi import APIRouter, Depends, Header, HTTPException

from .. import config
from ..schemas import LoginRequest, LoginResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _make_token(username: str) -> str:
    return hmac.new(config.SECRET_KEY.encode(), username.encode(),
                    hashlib.sha256).hexdigest()


@router.post("/login", response_model=LoginResponse)
def login(req: LoginRequest):
    if req.username != config.APP_USERNAME or req.password != config.APP_PASSWORD:
        raise HTTPException(status_code=401, detail="Sai tài khoản hoặc mật khẩu")
    return LoginResponse(token=_make_token(req.username), username=req.username)


def require_auth(authorization: str = Header(default="")) -> str:
    """Dependency: kiểm tra header 'Authorization: Bearer <token>'."""
    token = authorization.replace("Bearer ", "").strip()
    expected = _make_token(config.APP_USERNAME)
    if not token or not hmac.compare_digest(token, expected):
        raise HTTPException(status_code=401, detail="Chưa đăng nhập")
    return config.APP_USERNAME
