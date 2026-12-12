# PythonAnywhere Deployment & Upgrade Guide

This guide explains how to deploy or upgrade your already-launched **Social Assistant Platform** on [pythonanywhere.com](https://www.pythonanywhere.com).

## What Was Configured for PythonAnywhere
- **Single-Origin Hosting (`backend/config/urls.py` & `backend/core/views.py`)**: Django serves `frontend/index.html` at `/` and frontend assets (`/css/`, `/js/`, `/img/`) alongside `/api/`, `/api/v1/`, and `/admin/`.
- **Dynamic Frontend API URL (`frontend/js/api.js`)**: Automatically uses `${window.location.origin}/api` when hosted on PythonAnywhere (no hardcoded `127.0.0.1:8005` needed).
- **Production Settings (`backend/config/settings.py`)**: Supports `.pythonanywhere.com` in `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGIN_REGEXES`, `SECURE_PROXY_SSL_HEADER`, `WhiteNoiseMiddleware`, `DB_ENGINE` / `DATABASE_URL`, and `CONN_HEALTH_CHECKS`.
- **MySQL 8.0 & Relation Names (`social_assistant_db.sql`)**: Updated for PythonAnywhere MySQL compatibility (`json NOT NULL`, commented-out `CREATE DATABASE`/`USE`, and foreign key `CONSTRAINT` names matching the ER diagram diamonds).

---

## Step-by-Step Upgrade on PythonAnywhere

Open a **Bash console** on PythonAnywhere and run the following steps (replace `yourusername` and the project directory path with yours):

### 1. Update Code & Install Dependencies
```bash
cd ~/Social-Assistant-Final-Project
git pull origin master   # or upload/extract the new version files

# Activate your PythonAnywhere virtualenv
workon social-assistant-venv   # or: source ~/venv/bin/activate

pip install -r backend/requirements.txt
```

### 2. Configure `.env` for PythonAnywhere
Edit `backend/.env` (or root `.env`):
```ini
DEBUG=False
SECRET_KEY=replace-with-a-long-random-secret-key
ALLOWED_HOSTS=yourusername.pythonanywhere.com,.pythonanywhere.com
CSRF_TRUSTED_ORIGINS=https://yourusername.pythonanywhere.com,https://*.pythonanywhere.com
APP_BASE_URL=https://yourusername.pythonanywhere.com

# PythonAnywhere MySQL (from the Databases tab)
DB_ENGINE=django.db.backends.mysql
DB_HOST=yourusername.mysql.pythonanywhere-services.com
DB_NAME=yourusername$social_assistant_db
DB_USER=yourusername
DB_PASSWORD=your_mysql_password
DB_PORT=3306

# AI Assistant (OpenRouter)
AI_API_PROVIDER=openrouter
AI_MODEL_NAME=openrouter/free
AI_API_KEY=your_openrouter_api_key
```

### 3. Update Database (Choose Option A or Option B)

**Option A — Import the updated SQL dump (`social_assistant_db.sql`)** *(replaces existing tables with seeded data & named FK relations)*:
```bash
mysql -u yourusername -p -h yourusername.mysql.pythonanywhere-services.com 'yourusername$social_assistant_db' < social_assistant_db.sql
```
Then mark migrations as in sync if needed:
```bash
python backend/manage.py migrate --fake-initial
```

**Option B — Apply Django migrations to keep existing live data**:
```bash
python backend/manage.py migrate
```

### 4. Collect Static Files
```bash
python backend/manage.py collectstatic --noinput
```

### 5. Configure Web Tab on PythonAnywhere
1. Go to the **Web** tab on PythonAnywhere.
2. Verify **Virtualenv** points to your virtualenv path (e.g. `/home/yourusername/.virtualenvs/social-assistant-venv`).
3. Open your **WSGI configuration file** (`/var/www/yourusername_pythonanywhere_com_wsgi.py`) and use the template in [`pythonanywhere_wsgi.py`](pythonanywhere_wsgi.py), updating `USERNAME` and `PROJECT_DIR`.
4. *(Recommended for performance)* Under **Static files**, add:
   - URL: `/static/` → Directory: `/home/yourusername/Social-Assistant-Final-Project/backend/staticfiles`
   - URL: `/css/` → Directory: `/home/yourusername/Social-Assistant-Final-Project/frontend/css`
   - URL: `/js/` → Directory: `/home/yourusername/Social-Assistant-Final-Project/frontend/js`
   - URL: `/img/` → Directory: `/home/yourusername/Social-Assistant-Final-Project/frontend/img`
5. Click the green **Reload** button.

### 6. Verify Live Deployment
- Visit `https://yourusername.pythonanywhere.com/` (Frontend SPA)
- Visit `https://yourusername.pythonanywhere.com/api/health/` (should return `{"status": "ok", "database": {"status": "connected", ...}}`)
