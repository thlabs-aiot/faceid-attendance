"""Điểm vào ứng dụng: FastAPI phục vụ cả API và web app tĩnh."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import config, face_engine
from .database import init_db
from .routers import auth, enroll, attendance


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    print("Loading face recognition model...")
    face_engine.warmup()
    print("Ready.")
    yield


app = FastAPI(title="Điểm danh khuôn mặt", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(enroll.router)
app.include_router(attendance.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


# Phục vụ ảnh đã chụp (để app/web hiển thị trong lịch sử)
app.mount("/media", StaticFiles(directory=str(config.IMAGE_DIR)), name="media")

# Phục vụ web app (đặt cuối cùng để không che các route /api)
app.mount("/", StaticFiles(directory=str(config.FRONTEND_DIR), html=True), name="frontend")
