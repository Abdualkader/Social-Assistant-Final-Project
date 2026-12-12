"""
PythonAnywhere WSGI Configuration Template for Social Assistant Platform.

Copy the contents of this file into your PythonAnywhere Web tab WSGI file:
    /var/www/<yourusername>_pythonanywhere_com_wsgi.py
and replace <yourusername> and <project_folder> with your actual values.
"""

import os
import sys
from pathlib import Path

# ---------------------------------------------------------------------------
# 1. Update these paths to match your PythonAnywhere account and folder name
# ---------------------------------------------------------------------------
USERNAME = "yourusername"
PROJECT_DIR = Path(f"/home/{USERNAME}/Social-Assistant-Final-Project")
BACKEND_DIR = PROJECT_DIR / "backend"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# ---------------------------------------------------------------------------
# 2. Load environment variables from .env (backend/.env or project root .env)
# ---------------------------------------------------------------------------
try:
    from dotenv import load_dotenv
    if (BACKEND_DIR / ".env").exists():
        load_dotenv(BACKEND_DIR / ".env")
    if (PROJECT_DIR / ".env").exists():
        load_dotenv(PROJECT_DIR / ".env")
except ImportError:
    pass

# ---------------------------------------------------------------------------
# 3. Set Django settings module and expose WSGI application
# ---------------------------------------------------------------------------
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from config.wsgi import application  # noqa: E402, F401
