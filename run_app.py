#!/usr/bin/env python3
"""
=============================================================================
Social Assistant Platform - Master Setup, Dependency Installer & Runner
=============================================================================
This script performs a complete end-to-end check:
  1. Validates Python environment (>= 3.10).
  2. Creates and verifies the Python virtual environment (backend/venv).
  3. Ensures .env configuration exists (creates from .env.example if missing).
  4. Checks, downloads, and installs all required dependencies from requirements.txt.
  5. Verifies database connectivity:
     - Automatically connects to MySQL / XAMPP on port 3306.
     - Applies all database migrations to 'social_assistant_db' in MySQL.
     - Seeds initial demonstration data in MySQL.
  7. Concurrently launches both:
     - Django Backend REST API at http://127.0.0.1:8005/
     - Frontend Static Web Server at http://127.0.0.1:5500/
  8. Automatically launches your default web browser to the application.
  9. Handles graceful shutdown of both servers on Ctrl+C.
=============================================================================
"""

import os
import sys
import time
import shutil
import socket
import signal
import subprocess
import webbrowser
from pathlib import Path

# Paths
ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"
REQUIREMENTS_FILE = BACKEND_DIR / "requirements.txt"
VENV_DIR = BACKEND_DIR / "venv"

# Windows vs POSIX virtualenv python paths
if sys.platform == "win32":
    VENV_PYTHON = VENV_DIR / "Scripts" / "python.exe"
    VENV_PIP = VENV_DIR / "Scripts" / "pip.exe"
else:
    VENV_PYTHON = VENV_DIR / "bin" / "python"
    VENV_PIP = VENV_DIR / "bin" / "pip"


def print_banner():
    banner = r"""
=============================================================================
   _____            _       _             _       _              _   
  / ____|          (_)     | |     /\    (_)     (_)            | |  
 | (___   ___   ___ _  __ _| |    /  \    _ _ __  _  ___  _ __  | |_ 
  \___ \ / _ \ / __| |/ _` | |   / /\ \  | | '_ \| |/ _ \| '_ \ | __|
  ____) | (_) | (__| | (_| | |  / ____ \ | | |_) | | (_) | | | || |_ 
 |_____/ \___/ \___|_|\__,_|_| /_/    \_\|_| .__/|_|\___/|_| |_| \__|
                                           | |                       
                                           |_|                       
       Social Assistant Platform for Parents of Children with ASD
=============================================================================
"""
    print(banner)


def check_python_version():
    print("[1/6] Checking Python version...")
    major, minor = sys.version_info[:2]
    print(f"      Detected: Python {major}.{minor}.{sys.version_info[2]}")
    if major < 3 or (major == 3 and minor < 10):
        print(f"\n[ERROR] Python 3.10 or higher is required. Found Python {major}.{minor}.")
        sys.exit(1)
    print("      -> Python version check passed!")


def setup_virtual_environment():
    print("\n[2/6] Checking virtual environment (backend/venv)...")
    if not VENV_PYTHON.exists():
        print("      Creating a new virtual environment at 'backend/venv'...")
        try:
            subprocess.run([sys.executable, "-m", "venv", str(VENV_DIR)], check=True)
            print("      -> Virtual environment created successfully!")
        except Exception as e:
            print(f"[ERROR] Failed to create virtual environment: {e}")
            sys.exit(1)
    else:
        print(f"      -> Virtual environment already exists at '{VENV_DIR}'.")


def check_env_files():
    print("\n[3/6] Checking environment configuration (.env)...")
    env_example = ROOT_DIR / ".env.example"
    root_env = ROOT_DIR / ".env"
    backend_env = BACKEND_DIR / ".env"

    if not root_env.exists() and env_example.exists():
        print("      Creating root .env from .env.example...")
        shutil.copy(env_example, root_env)

    if not backend_env.exists() and env_example.exists():
        print("      Creating backend/.env from .env.example...")
        shutil.copy(env_example, backend_env)

    print("      -> Environment files verified.")


def install_requirements():
    print("\n[4/6] Verifying and installing required packages (requirements.txt)...")
    if not REQUIREMENTS_FILE.exists():
        print(f"[ERROR] requirements.txt not found at '{REQUIREMENTS_FILE}'.")
        sys.exit(1)

    print(f"      Running: {VENV_PIP.name} install -r requirements.txt ...")
    try:
        cmd = [str(VENV_PYTHON), "-m", "pip", "install", "-r", str(REQUIREMENTS_FILE)]
        subprocess.run(cmd, check=True)
        print("      -> All dependencies successfully installed and verified!")
    except Exception as e:
        print(f"[ERROR] Failed to install dependencies: {e}")
        sys.exit(1)


def is_port_open(host="127.0.0.1", port=3306, timeout=1.5):
    """Test if a TCP port is open and listening."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(timeout)
    try:
        sock.connect((host, port))
        sock.close()
        return True
    except (socket.timeout, ConnectionRefusedError, OSError):
        return False


def setup_database():
    print("\n[5/6] Initializing and preparing MySQL database (XAMPP)...")
    env = os.environ.copy()

    # Step A: Check if MySQL is running on port 3306
    mysql_active = is_port_open("127.0.0.1", 3306)

    # If not active on Windows, attempt to start XAMPP MySQL if installed
    if not mysql_active and sys.platform == "win32":
        xampp_mysqld = Path(r"C:\xampp\mysql\bin\mysqld.exe")
        xampp_myini = Path(r"C:\xampp\mysql\bin\my.ini")

        if xampp_mysqld.exists() and xampp_myini.exists():
            print("      MySQL port 3306 is not listening. Attempting to start XAMPP MySQL...")
            try:
                subprocess.Popen(
                    [str(xampp_mysqld), f"--defaults-file={xampp_myini}", "--standalone"],
                    cwd=r"C:\xampp",
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if hasattr(subprocess, 'CREATE_NEW_PROCESS_GROUP') else 0
                )
                for _ in range(6):
                    time.sleep(1)
                    if is_port_open("127.0.0.1", 3306):
                        mysql_active = True
                        break
            except Exception:
                pass

    if not mysql_active:
        print("\n" + "!" * 65)
        print(" [ERROR] MySQL is not running on 127.0.0.1:3306!")
        print(" This project is strictly configured to use MySQL (XAMPP).")
        print("!" * 65)
        print("\nTroubleshooting steps:")
        print(" 1. Open the XAMPP Control Panel.")
        print(" 2. Click 'Start' next to MySQL.")
        print(" 3. Verify that the MySQL module turns green and port 3306 is listening.")
        print(" 4. Re-run this launcher script.\n")
        sys.exit(1)

    print("      -> MySQL / MariaDB detected on port 3306 (XAMPP).")
    print("      Setting up 'social_assistant_db' and applying migrations...")
    try:
        setup_script = BACKEND_DIR / "setup_mysql.py"
        subprocess.run([str(VENV_PYTHON), str(setup_script)], cwd=str(BACKEND_DIR), env=env, check=True)
        print("      -> MySQL database ready and verified!")
        return {"DB_ENGINE": "django.db.backends.mysql"}
    except Exception as e:
        print(f"\n[ERROR] MySQL setup failed: {e}")
        print("Please ensure your XAMPP MySQL server is running and re-run.")
        sys.exit(1)


def run_platform(db_env_override):
    print("\n[6/6] Launching Social Assistant Platform...")
    env = os.environ.copy()
    env.update(db_env_override)

    manage_py = BACKEND_DIR / "manage.py"
    backend_port = 8005
    if is_port_open("127.0.0.1", backend_port):
        print(f"      [WARNING] Port {backend_port} is already in use by another process!")
    backend_cmd = [str(VENV_PYTHON), str(manage_py), "runserver", f"127.0.0.1:{backend_port}"]
    frontend_cmd = [str(VENV_PYTHON), "-m", "http.server", "5500"]

    print(f"      [1] Starting Django REST Backend at: http://127.0.0.1:{backend_port}/")
    backend_proc = subprocess.Popen(
        backend_cmd,
        cwd=str(BACKEND_DIR),
        env=env
    )

    print("      [2] Starting Frontend Web Server at: http://127.0.0.1:5500/")
    frontend_proc = subprocess.Popen(
        frontend_cmd,
        cwd=str(FRONTEND_DIR)
    )

    # Wait 2 seconds for servers to bind
    time.sleep(2)

    frontend_url = "http://127.0.0.1:5500/"
    backend_api_url = f"http://127.0.0.1:{backend_port}/api/health/"
    admin_url = f"http://127.0.0.1:{backend_port}/admin/"

    print("\n" + "=" * 75)
    print(" 🎉 ALL SYSTEMS OPERATIONAL!")
    print(f" 🌐 Frontend User Interface : {frontend_url}")
    print(f" ⚙️  Backend Health Check    : {backend_api_url}")
    print(f" 🛡️  Django Admin Portal     : {admin_url}")
    print("=" * 75)
    print(" Press Ctrl+C at any time in this window to stop both servers.")
    print("=" * 75 + "\n")

    # Open browser
    try:
        webbrowser.open(frontend_url)
    except Exception:
        pass

    try:
        while True:
            time.sleep(1)
            # Check if either process exited unexpectedly
            if backend_proc.poll() is not None:
                print("\n[ALERT] Backend process terminated unexpectedly.")
                break
            if frontend_proc.poll() is not None:
                print("\n[ALERT] Frontend process terminated unexpectedly.")
                break
    except KeyboardInterrupt:
        print("\n\nShutting down Social Assistant Platform...")
    finally:
        # Gracefully kill both processes
        for proc, name in [(backend_proc, "Backend"), (frontend_proc, "Frontend")]:
            if proc and proc.poll() is None:
                try:
                    proc.terminate()
                    proc.wait(timeout=3)
                except Exception:
                    try:
                        proc.kill()
                    except Exception:
                        pass
        print("Both servers have been cleanly stopped. Goodbye!\n")


def main():
    print_banner()
    check_python_version()
    setup_virtual_environment()
    check_env_files()
    install_requirements()
    db_env = setup_database()
    run_platform(db_env)


if __name__ == "__main__":
    main()
