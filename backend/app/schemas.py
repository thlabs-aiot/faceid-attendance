"""Pydantic schemas cho response API."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    token: str
    username: str
    role: str


class EmployeeOut(BaseModel):
    id: int
    employee_code: str
    full_name: str
    department: Optional[str] = None
    job_title: Optional[str] = None
    embedding_count: int = 0

    class Config:
        from_attributes = True


class EnrollResponse(BaseModel):
    success: bool
    employee: EmployeeOut
    captured_angles: int
    message: str


class RecognizeResponse(BaseModel):
    matched: bool
    employee: Optional[EmployeeOut] = None
    confidence: float = 0.0
    timestamp: Optional[datetime] = None
    location: Optional[str] = None
    message: str
