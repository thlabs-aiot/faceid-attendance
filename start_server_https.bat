@echo off
REM Khoi dong server qua HTTPS de dung camera tren dien thoai
cd /d "%~dp0"
call .venv\Scripts\activate.bat
cd backend
echo ===================================================================
echo  Server HTTPS dang chay.
echo.
echo  - Tren may tinh nay:     https://localhost:8000
echo  - Tren dien thoai (wifi): https://192.168.1.68:8000
echo.
echo  LUU Y: Chung chi tu ky nen trinh duyet se canh bao "khong an toan".
echo  Bam "Nang cao / Advanced" -> "Tiep tuc / Proceed" de vao. Sau do
echo  camera se hoat dong binh thuong.
echo.
echo  Nhan Ctrl+C de dung.
echo ===================================================================
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 ^
  --ssl-keyfile certs\key.pem --ssl-certfile certs\cert.pem
