"""
Django settings for Social Assistant Platform backend.
Week 1 - Project Initialization
"""

from pathlib import Path
import importlib.util
import os
from urllib.parse import unquote, urlparse
from dotenv import load_dotenv

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR.parent / 'frontend'

# Load environment variables from backend/.env or root .env
load_dotenv(BASE_DIR / '.env')
load_dotenv(BASE_DIR.parent / '.env')

# Quick-start development settings - unsuitable for production
# See https://docs.djangoproject.com/en/5.1/howto/deployment/checklist/

SECRET_KEY = os.getenv(
    'SECRET_KEY',
    'django-insecure-development-key-change-in-production-graduation-project'
)

DEBUG = os.getenv('DEBUG', 'True').strip().lower() in ('true', '1', 'yes')

ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv(
        'ALLOWED_HOSTS',
        '127.0.0.1,localhost,0.0.0.0,.pythonanywhere.com'
    ).split(',')
    if host.strip()
]

if '.pythonanywhere.com' not in ALLOWED_HOSTS and os.getenv('ALLOW_PYTHONANYWHERE_HOSTS', 'True').strip().lower() in ('true', '1', 'yes'):
    ALLOWED_HOSTS.append('.pythonanywhere.com')

for _pa_host_var in ('PYTHONANYWHERE_DOMAIN', 'PYTHONANYWHERE_SITE'):
    _pa_host = os.getenv(_pa_host_var, '').strip()
    if _pa_host and _pa_host not in ALLOWED_HOSTS:
        ALLOWED_HOSTS.append(_pa_host)

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        'CSRF_TRUSTED_ORIGINS',
        'https://*.pythonanywhere.com,http://127.0.0.1:8005,http://localhost:8005,http://127.0.0.1:5500,http://localhost:5500'
    ).split(',')
    if origin.strip()
]

_pa_domain = os.getenv('PYTHONANYWHERE_DOMAIN', '').strip()
if _pa_domain:
    _pa_origin = f"https://{_pa_domain}"
    if _pa_origin not in CSRF_TRUSTED_ORIGINS:
        CSRF_TRUSTED_ORIGINS.append(_pa_origin)

SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# Application definition
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # Third-party packages
    'rest_framework',
    'corsheaders',

    # Local apps
    'core.apps.CoreConfig',
    'api.apps.ApiConfig',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # Needs to be at top for CORS preflight
    'django.middleware.security.SecurityMiddleware',
    *(
        ['whitenoise.middleware.WhiteNoiseMiddleware']
        if importlib.util.find_spec('whitenoise') is not None
        else []
    ),
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'
ASGI_APPLICATION = 'config.asgi.application'

# Custom User Model
AUTH_USER_MODEL = 'core.User'

# Database Configuration
# Supports PythonAnywhere MySQL, local XAMPP MySQL/MariaDB, and optional SQLite via .env
DB_ENGINE = os.getenv('DB_ENGINE', '').strip()
DB_NAME = os.getenv('DB_NAME', '').strip()
DB_USER = os.getenv('DB_USER', '').strip()
DB_PASSWORD = os.getenv('DB_PASSWORD', '')
DB_HOST = os.getenv('DB_HOST', '').strip()
DB_PORT = str(os.getenv('DB_PORT', '')).strip()
DATABASE_URL = os.getenv('DATABASE_URL', '').strip()

if not DB_ENGINE and DATABASE_URL:
    _parsed_db = urlparse(DATABASE_URL)
    if _parsed_db.scheme.startswith('sqlite'):
        DB_ENGINE = 'django.db.backends.sqlite3'
        DB_NAME = DB_NAME or _parsed_db.path.lstrip('/') or str(BASE_DIR / 'db.sqlite3')
    elif _parsed_db.scheme.startswith('mysql'):
        DB_ENGINE = 'django.db.backends.mysql'
        DB_NAME = DB_NAME or _parsed_db.path.lstrip('/')
        DB_USER = DB_USER or unquote(_parsed_db.username or 'root')
        if not DB_PASSWORD and _parsed_db.password is not None:
            DB_PASSWORD = unquote(_parsed_db.password)
        DB_HOST = DB_HOST or (_parsed_db.hostname or '127.0.0.1')
        DB_PORT = DB_PORT or str(_parsed_db.port or 3306)

DB_ENGINE = DB_ENGINE or 'django.db.backends.mysql'

if DB_ENGINE == 'django.db.backends.sqlite3':
    _sqlite_name = DB_NAME or str(BASE_DIR / 'db.sqlite3')
    if _sqlite_name != ':memory:' and not os.path.isabs(_sqlite_name):
        _sqlite_name = str(BASE_DIR / _sqlite_name)
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': _sqlite_name,
        }
    }
else:
    DATABASES = {
        'default': {
            'ENGINE': DB_ENGINE,
            'NAME': DB_NAME or 'social_assistant_db',
            'USER': DB_USER or 'root',
            'PASSWORD': DB_PASSWORD,
            'HOST': DB_HOST or '127.0.0.1',
            'PORT': DB_PORT or '3306',
            'CONN_MAX_AGE': int(os.getenv('DB_CONN_MAX_AGE', '60')),
            'CONN_HEALTH_CHECKS': True,
            'OPTIONS': {
                'charset': 'utf8mb4',
                'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
            },
        }
    }



# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Django REST Framework Settings
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'api.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
        'rest_framework.renderers.BrowsableAPIRenderer',
    ],
    'EXCEPTION_HANDLER': 'api.exceptions.custom_exception_handler',
}

# JWT Token Expiration (Configured via environment variable)
JWT_EXPIRATION_HOURS = int(os.getenv('JWT_EXPIRATION_HOURS', '24'))

# External AI API Configuration (Week 9: AI Assistant & Generative AI Integration via OpenRouter Free Models)
AI_API_KEY = os.getenv('AI_API_KEY', '').strip()
AI_MODEL_NAME = os.getenv('AI_MODEL_NAME', 'openrouter/free').strip()
AI_API_PROVIDER = os.getenv('AI_API_PROVIDER', 'openrouter').strip().lower()
APP_BASE_URL = os.getenv('APP_BASE_URL', 'https://pythonanywhere.com').strip()

# Mandatory Medical & Educational Disclaimer Policy
AI_MEDICAL_DISCLAIMER = (
    "Disclaimer: This advice is for informational and educational support only and is "
    "not a substitute for professional medical, behavioral, or psychological diagnosis or treatment."
)

# CORS Configuration
if DEBUG:
    CORS_ALLOW_ALL_ORIGINS = True
else:
    raw_origins = os.getenv(
        'CORS_ALLOWED_ORIGINS',
        'http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:8005,http://localhost:8005'
    )
    CORS_ALLOWED_ORIGINS = [origin.strip() for origin in raw_origins.split(',') if origin.strip()]
    CORS_ALLOWED_ORIGIN_REGEXES = [
        r"^https://.*\.pythonanywhere\.com$",
    ]

CORS_ALLOW_CREDENTIALS = True

if not DEBUG:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
