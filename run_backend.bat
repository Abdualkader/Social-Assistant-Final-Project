@echo off
title Social Assistant - Backend Server (XAMPP MySQL)
echo =========================================================
echo  Social Assistant Platform - Backend Server 
echo =========================================================
echo.
cd /d "%~dp0backend"

if exist "venv\Scripts\python.exe" (
    echo Using project virtual environment...
    venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
) else (
    echo Using system Python...
    python manage.py runserver 127.0.0.1:8000
)

echo.
pause
