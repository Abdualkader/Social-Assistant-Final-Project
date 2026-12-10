@echo off
chcp 65001 >nul
title Social Assistant Platform - Launcher
color 0B

echo.
echo =======================================================================
echo   Social Assistant Platform for Parents of Children with ASD
echo   Checking Requirements, Installing Dependencies, and Launching App...
echo =======================================================================
echo.

cd /d "%~dp0"

:: Check if Python is installed
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python was not found in your system PATH!
    echo Please download and install Python 3.10+ from https://www.python.org/
    echo Make sure to check the box "Add Python to PATH" during installation.
    echo.
    pause
    exit /b 1
)

:: Run the master setup and launcher script
python run_app.py

if %errorlevel% neq 0 (
    echo.
    echo [NOTICE] Launcher exited with code %errorlevel%.
    echo.
    pause
)
