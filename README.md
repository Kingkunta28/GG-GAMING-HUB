# GG Gaming Hub Inventory Tracker

A local inventory record tracker built with Django REST Framework, SQLite, React, and Vite.

## Run the backend

From `inventory/backend`:

```powershell
..\..\venv\Scripts\Activate.ps1
python manage.py runserver
```

The API is available at <http://127.0.0.1:8000/api/records/>.

## Run the frontend

In a second terminal, from `inventory/frontend`:

```powershell
npm run dev
```

Open <http://localhost:5173/>.

Inventory data is stored persistently in `backend/db.sqlite3`.

## Verification

```powershell
# backend
..\..\venv\Scripts\python.exe manage.py check
..\..\venv\Scripts\python.exe manage.py test

# frontend
npm run build
```
