# دليل الاستضافة المجانية على PythonAnywhere (مشروع المساعد الاجتماعي)

هذا الدليل يوضّح خطوات رفع وتشغيل مشروع **منصة المساعد الاجتماعي لأولياء أمور وأخصائيي أطفال طيف التوحد** مجاناً بالكامل على منصة **PythonAnywhere** (الخطة المجانية Beginner)، باستخدام قاعدة بيانات **SQLite** (المدعومة مجاناً بالكامل دون الحاجة لترقية الحساب) والملفات الثابتة وإعدادات الذكاء الاصطناعي عبر **OpenRouter**.

---

## ملاحظات مهمة قبل البدء (الحساب المجاني)

1. **قاعدة البيانات في الحساب المجاني (SQLite بدلاً من MySQL):**
   - الحسابات المجانية الحديثة في PythonAnywhere تعرض رسالة `Upgrade required: MySQL is not available on free accounts` عند فتح تبويب **Databases**.
   - تم تهيئة المشروع في `backend/config/settings.py` ليدعم **SQLite** تلقائياً عند تعيين `DB_ENGINE=django.db.backends.sqlite3`، مع الإبقاء على MySQL افتراضياً للتشغيل المحلي على XAMPP.
   - لذلك **لا تحتاج** إلى فتح تبويب Databases أو إنشاء قاعدة MySQL عند النشر المجاني على PythonAnywhere.
2. **الرابط العام للموقع:** سيكون من الشكل `https://USERNAME.pythonanywhere.com` (حيث `USERNAME` هو اسم حسابك على PythonAnywhere)، وسيقدّم Django الواجهة الأمامية (`frontend/`) وواجهات الـ API (`/api/`) من نفس النطاق تلقائياً.
3. **الذكاء الاصطناعي (OpenRouter vs Gemini):**
   - في الخطة المجانية على PythonAnywhere، يتم تقييد الاتصالات الصادرة بقائمة نطاقات مسموحة (Allowlist).
   - نطاق **OpenRouter** (`openrouter.ai`) يعمل على الحساب المجاني عند استخدام `AI_API_PROVIDER=openrouter` و `AI_MODEL_NAME=openrouter/free`.
   - أما نطاق Google Gemini المباشر (`generativelanguage.googleapis.com`) فقد يكون محجوباً على الحسابات المجانية، لذلك يُنصح باستخدام OpenRouter في الاستضافة المجانية.
4. **الأمان:** لا تقم أبداً برفع ملف `.env` أو ملفات قاعدة البيانات المحلية أو أي مفاتيح API إلى GitHub. ملف `.gitignore` يتجاهل `.env` و `*.sqlite3` تلقائياً.

---

## الخطوة 1: رفع التحديثات الأخيرة إلى GitHub

من جهازك داخل مجلد المشروع الرئيسي (`Social Assistant Final Project`)، تأكد من رفع آخر التعديلات (بما فيها دعم SQLite في `settings.py`) إلى GitHub:

```bash
git status
git add .
git commit -m "Configure SQLite and PythonAnywhere free hosting support"
git push origin master
```

> **ملاحظة:** إذا كان الفرع الرئيسي في مستودعك اسمه `main` بدلاً من `master` فاستخدم `git push origin main`.

---

## الخطوة 2: سحب المشروع في PythonAnywhere

1. ادخل إلى حسابك المجاني على [pythonanywhere.com](https://www.pythonanywhere.com/).
2. من لوحة التحكم، افتح **Consoles** ← **Bash**.
3. اسحب المشروع من GitHub إلى مجلدك الرئيسي:

```bash
cd ~
git clone https://github.com/Abdualkader/Social-Assistant-Final-Project.git social_assistant
cd ~/social_assistant
```

*(إذا كنت قد سحبت المشروع مسبقاً، نفّذ فقط `cd ~/social_assistant && git pull origin master`).*

---

## الخطوة 3: إنشاء البيئة الافتراضية وتثبيت الحزم

في نفس نافذة **Bash**:

```bash
mkvirtualenv --python=/usr/bin/python3.13 sa-venv
pip install --upgrade pip
pip install Django djangorestframework django-cors-headers python-dotenv PyJWT cryptography pandas numpy
```

> **ملاحظة:** استخدام SQLite على PythonAnywhere لا يحتاج إلى تثبيت `mysqlclient` أو تجميع أي مكتبات C لـ MySQL، مما يجعل التثبيت أسرع وأكثر سلاسة ويوفر من مساحة الـ 512MB المجانية. (وإذا أردت تثبيت كامل `requirements.txt` لاحقاً عند الترقية إلى خطة مدفوعة مع MySQL يمكنك تشغيل `pip install -r ~/social_assistant/backend/requirements.txt`).

---

## الخطوة 4: إنشاء ملف `.env` على الخادم (إعداد SQLite)

في نافذة **Bash**، أنشئ ملف `.env` داخل مجلد `backend`:

```bash
nano ~/social_assistant/backend/.env
```

ألصق المحتوى التالي بعد استبدال `USERNAME` و `YOUR_OPENROUTER_API_KEY` ووضع `SECRET_KEY` طويل وعشوائي:

```ini
DEBUG=False
SECRET_KEY=replace-this-with-a-long-random-secret-key
ALLOWED_HOSTS=USERNAME.pythonanywhere.com
CORS_ALLOWED_ORIGINS=https://USERNAME.pythonanywhere.com
CSRF_TRUSTED_ORIGINS=https://USERNAME.pythonanywhere.com

DB_ENGINE=django.db.backends.sqlite3
DB_NAME=db.sqlite3

AI_API_PROVIDER=openrouter
AI_MODEL_NAME=openrouter/free
AI_API_KEY=YOUR_OPENROUTER_API_KEY
```

لحفظ الملف في `nano`: اضغط `Ctrl+O` ثم `Enter`، ثم `Ctrl+X` للخروج.

---

## الخطوة 5: إنشاء قاعدة بيانات SQLite وبذر البيانات وتجميع الملفات الثابتة

من نافذة **Bash** (تأكد أن البيئة `(sa-venv)` نشطة، وإلا شغّل `workon sa-venv`):

```bash
cd ~/social_assistant/backend
python manage.py check
python manage.py migrate
python manage.py seed_data
python manage.py collectstatic --noinput
```

سينشئ الأمر `migrate` ملف قاعدة البيانات في المسار `/home/USERNAME/social_assistant/backend/db.sqlite3` تلقائياً، وسيقوم `seed_data` بإضافة الحسابات والبيانات التجريبية.

---

## الخطوة 6: إعداد تطبيق الويب (Web Tab) وملف WSGI

1. افتح تبويب **Web** ← **Add a new web app**.
2. اختر النطاق المجاني `USERNAME.pythonanywhere.com`.
3. اختر **Manual configuration** (وليس Django wizard الافتراضي) ثم اختر **Python 3.13**.
4. في قسم **Virtualenv**، أدخل مسار البيئة الافتراضية:
   ```text
   /home/USERNAME/.virtualenvs/sa-venv
   ```
5. في قسم **Code**، اضبط **Source code** على:
   ```text
   /home/USERNAME/social_assistant/backend
   ```
6. افتح رابط **WSGI configuration file** في نفس الصفحة، واحذف محتواه بالكامل واستبدله بالتالي (مع استبدال `USERNAME` باسم حسابك):

```python
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

project_backend = Path('/home/USERNAME/social_assistant/backend')
if str(project_backend) not in sys.path:
    sys.path.insert(0, str(project_backend))

load_dotenv(project_backend / '.env')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
```

7. اضغط **Save** في محرر WSGI ثم ارجع إلى تبويب **Web**.

---

## الخطوة 7: ضبط الملفات الثابتة (Static files) وتشغيل الموقع

في تبويب **Web** ← قسم **Static files**، أضف المداخل الأربعة التالية:

| URL | Directory |
| :--- | :--- |
| `/static/` | `/home/USERNAME/social_assistant/backend/staticfiles` |
| `/css/` | `/home/USERNAME/social_assistant/frontend/css` |
| `/js/` | `/home/USERNAME/social_assistant/frontend/js` |
| `/img/` | `/home/USERNAME/social_assistant/frontend/img` |

بعد ذلك، اصعد لأعلى صفحة **Web** واضغط الزر الأخضر **Reload USERNAME.pythonanywhere.com**.

---

## الخطوة 8: التحقق بعد النشر واستكشاف الأخطاء

1. افتح في المتصفح:
   - `https://USERNAME.pythonanywhere.com/` (يجب أن تظهر الصفحة الرئيسية وتظهر حالة الاتصال بـ API متصلة).
   - `https://USERNAME.pythonanywhere.com/api/health/` (يجب أن يرجع JSON وتظهر قيمة `database.engine` كـ `sqlite`).
2. إذا ظهر خطأ **500** أو لم يفتح الموقع، راجع سجل الأخطاء من تبويب **Web** ← **Error log**.
3. **أشهر الأخطاء السريعة وحلولها:**
   - **Bad Request (400):** تأكد أن `ALLOWED_HOSTS` في `.env` يطابق `USERNAME.pythonanywhere.com` بدون `https://`.
   - **CSRF Verification Failed (403):** تأكد أن `CSRF_TRUSTED_ORIGINS` يحتوي على `https://USERNAME.pythonanywhere.com`.
   - **`no such table` في SQLite:** تأكد من تنفيذ `python manage.py migrate` و `python manage.py seed_data` داخل `~/social_assistant/backend` مع وجود `DB_ENGINE=django.db.backends.sqlite3` في `backend/.env`، ثم اضغط **Reload** في تبويب **Web**.
4. **تنبيه الخطة المجانية (التجديد الدوري):** الحساب المجاني في PythonAnywhere يتطلب الدخول إلى تبويب **Web** والضغط على زر **Run until 3 months from today** كل 3 أشهر للإبقاء على الموقع متاحاً على الإنترنت.

---

## التحديث لاحقاً بعد أي تعديل في الكود

عندما تدفع تحديثات جديدة إلى GitHub، افتح **Bash** في PythonAnywhere ونفّذ:

```bash
cd ~/social_assistant
git pull origin master
workon sa-venv
cd ~/social_assistant/backend
python manage.py migrate
python manage.py collectstatic --noinput
```

ثم اضغط **Reload** في تبويب **Web**.
