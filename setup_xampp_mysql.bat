@echo off
title Social Assistant - XAMPP MySQL Setup
echo =========================================================
echo  Social Assistant Platform - XAMPP MySQL Database Setup 
echo =========================================================
echo.
echo Make sure MySQL is running in your XAMPP Control Panel.
echo.
cd /d "%~dp0backend"

if exist "venv\Scripts\python.exe" (
    echo Using project virtual environment...
    venv\Scripts\python.exe setup_mysql.py
) else (
    echo Using system Python...
    python setup_mysql.py
)

echo.
pause
