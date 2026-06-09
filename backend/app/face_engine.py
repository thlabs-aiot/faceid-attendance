"""Bộ máy nhận diện khuôn mặt dùng InsightFace (SCRFD + ArcFace).

- detect_largest_face: phát hiện và trả về khuôn mặt lớn nhất trong ảnh.
- Embedding trả về đã được chuẩn hoá L2 nên cosine similarity = tích vô hướng.
"""
from __future__ import annotations

import io
from dataclasses import dataclass
from typing import Optional

import numpy as np
from PIL import Image

from . import config

_app = None  # singleton FaceAnalysis


def get_app():
    global _app
    if _app is None:
        from insightface.app import FaceAnalysis
        app = FaceAnalysis(name=config.FACE_MODEL_NAME,
                           providers=["CPUExecutionProvider"])
        app.prepare(ctx_id=0, det_size=config.DET_SIZE)
        _app = app
    return _app


@dataclass
class DetectedFace:
    embedding: np.ndarray          # 512-d, đã chuẩn hoá L2
    bbox: np.ndarray               # [x1, y1, x2, y2]
    det_score: float
    area: float


def _bytes_to_bgr(image_bytes: bytes) -> np.ndarray:
    """Đọc ảnh (JPEG/PNG) -> mảng BGR cho InsightFace."""
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    rgb = np.array(img)
    return rgb[:, :, ::-1].copy()  # RGB -> BGR


def detect_largest_face(image_bytes: bytes) -> Optional[DetectedFace]:
    """Trả về khuôn mặt lớn nhất, hoặc None nếu không thấy mặt."""
    bgr = _bytes_to_bgr(image_bytes)
    faces = get_app().get(bgr)
    if not faces:
        return None
    best = None
    best_area = -1.0
    for f in faces:
        x1, y1, x2, y2 = f.bbox
        area = float((x2 - x1) * (y2 - y1))
        if area > best_area:
            best_area = area
            best = f
    emb = best.normed_embedding.astype(np.float32)
    return DetectedFace(embedding=emb, bbox=best.bbox,
                        det_score=float(best.det_score), area=best_area)


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    """Hai vector đã chuẩn hoá L2 -> cosine = dot product."""
    return float(np.dot(a, b))


def warmup():
    """Gọi lúc khởi động để load model sẵn (tránh chậm request đầu tiên)."""
    get_app()
