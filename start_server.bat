@echo off
REM Khoi dong server diem danh khuon mat (chay local)
cd /d "%~dp0"
call .venv\Scripts\activate.bat
cd backend
echo ================================================
echo  Server dang chay tai:  http://localhost:8000
echo  Mo trinh duyet va dang nhap: admin / 123456
echo  Nhan Ctrl+C de dung.
echo ================================================
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
