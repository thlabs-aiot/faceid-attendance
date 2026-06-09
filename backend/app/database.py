"""Khởi tạo SQLAlchemy engine + session cho SQLite."""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from . import config

connect_args = {"check_same_thread": False} if config.DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(config.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Dependency cấp một session cho mỗi request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from . import models  # noqa: F401  (đảm bảo model được đăng ký)
    Base.metadata.create_all(bind=engine)

    # Seed default users
    import hashlib
    db = SessionLocal()
    try:
        def hash_pwd(p: str):
            return hashlib.sha256(p.encode()).hexdigest()
            
        if not db.query(models.User).filter_by(username="admin").first():
            admin = models.User(username="admin", password_hash=hash_pwd("123456"), role="admin")
            db.add(admin)
        if not db.query(models.User).filter_by(username="nv01").first():
            # Tự động tạo 1 nhân viên mặc định để liên kết
            nv_emp = db.query(models.Employee).filter_by(employee_code="NV01").first()
            if not nv_emp:
                nv_emp = models.Employee(employee_code="NV01", full_name="Nhân viên Test 01", department="Test")
                db.add(nv_emp)
                db.flush()
                
            nv_user = models.User(username="nv01", password_hash=hash_pwd("123456"), role="employee", employee_id=nv_emp.id)
            db.add(nv_user)
        db.commit()
    finally:
        db.close()
