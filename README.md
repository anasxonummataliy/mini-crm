# Webtexno Mini CRM

Korxona xodimlari, mijozlari va topshiriqlarini boshqarish uchun Webtexno Mini CRM platformasi.

## Texnologiyalar (Backend)

- Python 3.12+ (3.13)
- Django 5.x + Django REST Framework
- Simple JWT (`djangorestframework-simplejwt` + token blacklist)
- PostgreSQL
- Swagger / Redoc (`drf-spectacular`)
- `django-filter`, `django-cors-headers`
- `pytest` + `pytest-django`

## Ishga tushirish

### 1. Docker Compose orqali

```bash
cp .env.example .env
docker compose up --build
```

- Backend API: http://localhost:8000/api/v1/
- Swagger UI: http://localhost:8000/api/docs/
- Redoc: http://localhost:8000/api/redoc/

### 2. Mahalliy muhitda (uv + PostgreSQL)

```bash
cp .env.example .env
# .env faylida POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD qiymatlarini sozlang
cd backend
uv sync
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver
```

### 3. Testlarni ishga tushirish (PostgreSQL)

```bash
cd backend
.venv/bin/pytest
```

### 4. Frontendni Vercel’ga joylash

1. Vercel’da loyihani import qiling va **Root Directory** sifatida `frontend` ni tanlang.
2. **Environment Variables** bo‘limiga qo‘shing:
   - `NEXT_PUBLIC_API_URL=https://<backend-domain>/api/v1`
3. Backend `.env` faylida `CORS_ALLOWED_ORIGINS` (yoki `CORS_ALLOWED_ORIGIN_REGEXES=^https://.*\.vercel\.app$`) ga Vercel domeningizni qo‘shing.
