"""
Social Assistant Platform - MySQL & XAMPP Initialization Script
Automates database creation, migration execution, and seeding.
"""

import os
import sys
from pathlib import Path

# Setup paths
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BACKEND_DIR.parent

sys.path.insert(0, str(BACKEND_DIR))

# Load .env variables
from dotenv import load_dotenv
load_dotenv(BACKEND_DIR / '.env')
load_dotenv(PROJECT_DIR / '.env')

def main():
    print("=" * 65)
    print(" Social Assistant Platform - MySQL (XAMPP) Setup & Migration ")
    print("=" * 65)

    db_name = os.getenv('DB_NAME', 'social_assistant_db')
    db_user = os.getenv('DB_USER', 'root')
    db_password = os.getenv('DB_PASSWORD', '')
    db_host = os.getenv('DB_HOST', '127.0.0.1')
    db_port = int(os.getenv('DB_PORT', '3306'))

    print(f"\n[1/4] Verifying connection to MySQL / MariaDB...")
    print(f"      Host: {db_host}:{db_port} | User: {db_user} | Target DB: {db_name}")

    # Use pymysql or MySQLdb to connect to the MySQL daemon directly
    conn = None
    try:
        import pymysql
        conn = pymysql.connect(
            host=db_host,
            port=db_port,
            user=db_user,
            password=db_password,
            charset='utf8mb4',
            autocommit=True
        )
    except Exception as e_pymysql:
        try:
            import MySQLdb
            conn = MySQLdb.connect(
                host=db_host,
                port=db_port,
                user=db_user,
                passwd=db_password,
                charset='utf8mb4'
            )
            conn.autocommit(True)
        except Exception as e_mysqldb:
            print("\n" + "!" * 65)
            print(" [ERROR] Could not connect to MySQL server via XAMPP!")
            print(f" Error details: {e_pymysql}")
            print("!" * 65)
            print("\nTroubleshooting steps:")
            print(" 1. Open the XAMPP Control Panel.")
            print(" 2. Click 'Start' next to MySQL.")
            print(" 3. Verify that the MySQL module turns green and port 3306 is listening.")
            print(" 4. Re-run this script.\n")
            sys.exit(1)

    print("      -> Connection to MySQL server successful!")

    # Create database if not exists
    print(f"\n[2/4] Ensuring database '{db_name}' exists...")
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
                f"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
            )
        conn.close()
        print(f"      -> Database '{db_name}' is verified and ready.")
    except Exception as e:
        print(f" [ERROR] Failed to create database '{db_name}': {e}")
        sys.exit(1)

    # Initialize Django environment
    print("\n[3/4] Running Django database migrations...")
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    import django
    django.setup()

    from django.core.management import call_command
    try:
        call_command('migrate', interactive=False)
        print("      -> All migrations applied successfully to MySQL!")
    except Exception as e:
        print(f" [ERROR] Migration failed: {e}")
        sys.exit(1)

    # Seed development data
    print("\n[4/4] Populating database with development test data...")
    try:
        call_command('seed_data')
        print("      -> Development data seeded successfully!")
    except Exception as e:
        print(f" [WARNING] Seeding encountered an issue or records already exist: {e}")

    print("\n" + "=" * 65)
    print(" SUCCESS: MySQL Database via XAMPP is fully configured and ready! ")
    print("=" * 65)
    print(" To start the Django development server, run:")
    print("   python manage.py runserver 127.0.0.1:8000\n")

if __name__ == '__main__':
    main()
