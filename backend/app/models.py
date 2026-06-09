"""Các bảng dữ liệu."""
from datetime import datetime

from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship

from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="employee")  # "admin" hoặc "employee"
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=True)

    employee = relationship("Employee")


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    employee_code = Column(String, unique=True, index=True, nullable=False)  # Mã NV
    full_name = Column(String, nullable=False)                               # Họ tên
    department = Column(String)                                              # Phòng/Tổ
    job_title = Column(String)                                              # Công việc
    created_at = Column(DateTime, default=datetime.utcnow)

    embeddings = relationship("FaceEmbedding", back_populates="employee",
                              cascade="all, delete-orphan")
    logs = relationship("AttendanceLog", back_populates="employee")


class FaceEmbedding(Base):
    """Mỗi góc mặt khi đăng ký lưu thành một embedding 512 chiều (JSON)."""
    __tablename__ = "face_embeddings"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    vector = Column(Text, nullable=False)   # JSON list[float] đã chuẩn hoá L2
    angle = Column(String)                  # nhãn góc: front/left/right/up/down
    image_path = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

    employee = relationship("Employee", back_populates="embeddings")


class AttendanceLog(Base):
    __tablename__ = "attendance_logs"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)  # giờ server
    source = Column(String)             # "web" hoặc "jetson"
    confidence = Column(Float)          # độ tương đồng khi nhận diện
    location = Column(String)           # tên địa điểm (người dùng/cấu hình)
    gps_lat = Column(Float)
    gps_lng = Column(Float)
    liveness_score = Column(Float)      # điểm chống giả mạo (giai đoạn sau)
    image_path = Column(String)

    employee = relationship("Employee", back_populates="logs")
