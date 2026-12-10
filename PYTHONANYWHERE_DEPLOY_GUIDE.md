# دليل الاستضافة المجانية على PythonAnywhere (مشروع المساعد الاجتماعي)

هذا الدليل يوضّح خطوات رفع وتشغيل مشروع **منصة المساعد الاجتماعي لأولياء أمور وأخصائيي أطفال طيف التوحد** مجاناً بالكامل على منصة **PythonAnywhere** (الخطة المجانية Beginner)، مع ربط قاعدة بيانات **MySQL** والملفات الثابتة (الواجهة الأمامية) وإعدادات الذكاء الاصطناعي عبر **OpenRouter**.

---

## ملاحظات مهمة قبل البدء (مقارنة بالخطة المجانية)

1. **الرابط العام للموقع:** سيكون من الشكل `https://USERNAME.pythonanywhere.com` (حيث `USERNAME` هو اسم حسابك على PythonAnywhere)، وسيعمل Django على تقديم الواجهة الأمامية (`frontend/`) وواجهات الـ API (`/api/`) من نفس النطاق تلقائياً.
2. **قاعدة البيانات المجانية:** توفّر PythonAnywhere قاعدة بيانات **MySQL** مدمجة ومجانية، وبصيغة اسم مثل `USERNAME$social_assistant_db`.
3. **الذكاء الاصطناعي (OpenRouter vs Gemini):**
   - في الخطة المجانية على PythonAnywhere، يتم تقييد الاتصالات الصادرة بقائمة نطاقات مسموحة (Allowlist).
   - نطاق **OpenRouter** (`openrouter.ai`) مدرج ضمن القائمة المسموحة مجاناً ويعمل بشكل مباشر عند استخدام `AI_API_PROVIDER=openrouter` و `AI_MODEL_NAME=openrouter/free`.
   - أما نطاق Google Gemini المباشر (`generativelanguage.googleapis.com`) فقد يكون محجوباً على الحسابات المجانية ما لم تطلب إضافته من دعم PythonAnywhere، لذلك يُنصح باستخدام OpenRouter في الاستضافة المجانية.
4. **الأمان:** لا تقم أبداً برفع ملف `.env` أو أي مفاتيح API إلى GitHub. ملف `.gitignore` في المشروع يتجاهل `.env` تلقائياً.

---

## الخطوة 1: رفع التحديثات الأخيرة إلى GitHub

من جهازك داخل مجلد المشروع الرئيسي (`Social Assistant Final Project`)، تأكد من رفع التعديلات الجديدة إلى المستودع (Repository) الخاص بك على GitHub:

```bash
git status
git add .
git commit -m "Configure project for PythonAnywhere free hosting"
git push origin master
```

> **ملاحظة:** إذا كان الفرع الرئيسي في مستودعك اسمه `main` بدلاً من `master` فاستخدم `git push origin main`.

---

## الخطوة 2: إنشاء حساب مجاني وسحب المشروع في PythonAnywhere

1. أنشئ حساباً مجانياً (Beginner account) على [pythonanywhere.com](https://www.pythonanywhere.com/).
2. من لوحة التحكم، افتح **Consoles** ← **Bash**.
3. اسحب المشروع من GitHub إلى مجلدك الرئيسي (استبدل رابط المستودع برابطك إذا لزم):

```bash
cd ~
git clone https://github.com/Abdualkader/Social-Assistant-Final-Project.git social_assistant
cd ~/social_assistant
```

---

## الخطوة 3: إنشاء البيئة الافتراضية وتثبيت الحزم

في نفس نافذة **Bash**:

```bash
mkvirtualenv --python=/usr/bin/python3.13 sa-venv
pip install --upgrade pip
pip install -r ~/social_assistant/backend/requirements.txt
```

> **ملاحظة في حال فشل تثبيت `mysqlclient`:**
> إذا واجهت خطأ أثناء بناء `mysqlclient`، فإن المشروع مهيّأ مسبقاً للعمل عبر `PyMySQL` (موجود في `backend/config/__init__.py` من خلال `pymysql.install_as_MySQLdb()`). يمكنك تثبيت بقية الحزم مباشرة عبر:
> ```bash
> pip install Django djangorestframework django-cors-headers python-dotenv PyJWT cryptography pymysql pandas numpy
> ```

---

## الخطوة 4: إنشاء قاعدة بيانات MySQL في PythonAnywhere

1. افتح تبويب **Databases** في لوحة تحكم PythonAnywhere.
2. إذا طُلب منك إنشاء كلمة مرور لـ MySQL لأول مرة، قم بتعيين كلمة مرور واحفظها جيداً.
3. في قسم **Create a database**، اكتب اسم القاعدة: `social_assistant_db` ثم اضغط **Create**.
4. دوّن البيانات التي تظهر لك في نفس الصفحة:
   - **Database host address:** يكون عادةً `USERNAME.mysql.pythonanywhere-services.com`
   - **Username:** هو `USERNAME`
   - **Database name:** هو `USERNAME$social_assistant_db`

---

## الخطوة 5: إنشاء ملف `.env` على الخادم

في نافذة **Bash**، أنشئ ملف `.env` داخل مجلد `backend`:

```bash
nano ~/social_assistant/backend/.env
```

ألصق المحتوى التالي بعد استبدال `USERNAME` و `YOUR_MYSQL_PASSWORD` و `YOUR_OPENROUTER_API_KEY` ووضع `SECRET_KEY` قوي:

```ini
DEBUG=False
SECRET_KEY=replace-this-with-a-long-random-secret-key
ALLOWED_HOSTS=USERNAME.pythonanywhere.com
CORS_ALLOWED_ORIGINS=https://USERNAME.pythonanywhere.com
CSRF_TRUSTED_ORIGINS=https://USERNAME.pythonanywhere.com

DB_ENGINE=django.db.backends.mysql
DB_NAME=USERNAME$social_assistant_db
DB_USER=USERNAME
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_HOST=USERNAME.mysql.pythonanywhere-services.com
DB_PORT=3306

AI_API_PROVIDER=openrouter
AI_MODEL_NAME=openrouter/free
AI_API_KEY=YOUR_OPENROUTER_API_KEY
```

لحفظ الملف في `nano`: اضغط `Ctrl+O` ثم `Enter`، ثم `Ctrl+X` للخروج.

---

## الخطوة 6: ترحيل الجداول وبذر البيانات التجريبية وتجميع الملفات الثابتة

من نافذة **Bash** (تأكد أن البيئة `(sa-venv)` نشطة):

```bash
cd ~/social_assistant/backend
python manage.py check
python manage.py migrate
python manage.py seed_data
python manage.py collectstatic --noinput
```

---

## الخطوة 7: إعداد تطبيق الويب (Web Tab) وملف WSGI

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

## الخطوة 8: ضبط الملفات الثابتة (Static files) وتشغيل الموقع

في تبويب **Web** ← قسم **Static files**، أضف المداخل الأربعة التالية لكي يقدّم خادم الويب ملفات Django Admin والواجهة الأمامية بأعلى سرعة:

| URL | Directory |
| :--- | :--- |
| `/static/` | `/home/USERNAME/social_assistant/backend/staticfiles` |
| `/css/` | `/home/USERNAME/social_assistant/frontend/css` |
| `/js/` | `/home/USERNAME/social_assistant/frontend/js` |
| `/img/` | `/home/USERNAME/social_assistant/frontend/img` |

بعد ذلك، اصعد لأعلى صفحة **Web** واضغط الزر الأخضر **Reload USERNAME.pythonanywhere.com**.

---

## الخطوة 9: التحقق بعد النشر واستكشاف الأخطاء

1. افتح في المتصفح:
   - `https://USERNAME.pythonanywhere.com/` (يجب أن تظهر الصفحة الرئيسية للمنصة وتتحقق حالة `/api/health/` بنجاح).
   - `https://USERNAME.pythonanywhere.com/api/health/` (يجب أن يرجع استجابة JSON لحالة الخادم).
2. إذا ظهر خطأ **500** أو لم يفتح الموقع، راجع سجل الأخطاء من تبويب **Web** ← **Error log**.
3. **أشهر الأخطاء السريعة وحلولها:**
   - **Bad Request (400):** تأكد أن `ALLOWED_HOSTS` في `.env` يطابق `USERNAME.pythonanywhere.com` بدون `https://`.
   - **CSRF Verification Failed (403):** تأكد أن `CSRF_TRUSTED_ORIGINS` يحتوي على `https://USERNAME.pythonanywhere.com`.
   - **فشل اتصال قاعدة البيانات:** راجع قيم `DB_NAME` (`USERNAME$social_assistant_db`) و `DB_HOST` (`USERNAME.mysql.pythonanywhere-services.com`).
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
