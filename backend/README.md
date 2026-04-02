# EarthPulse — Backend

FastAPI backend serving real-time geophysical event data.

## Setup

```bash
# Install dependencies
pip install -r requirements.txt

# Set required environment variable
export DATABASE_URL=postgresql://earth_user:earth_password@localhost:5432/earthpulse

# Apply migrations (from backend/)
alembic upgrade head

# Start dev server (from backend/src/)
cd src
uvicorn app.main:app --reload
```

API docs available at `http://localhost:8000/docs`.

See the [root README](../README.md) for full documentation.
