# EarthPulse

An interactive, data-driven dashboard that visualizes Earth system metrics (climate, land cover, ocean health) in near real-time, built for researchers and policy makers.
A real-time 3D visualization of geophysical events — earthquakes, volcanic activity, and tropical storms — rendered on an interactive globe.

![EarthPulse](docs/preview.png)

---

## Features

- **Interactive 3D Globe** — rotatable, zoomable Earth built with Three.js and React Three Fiber
- **Live Earthquake Feed** — polls USGS every 60 seconds; events streamed to clients via WebSocket
- **Volcanic Activity** — pulls USGS HANS API notices every 5 minutes
- **Tropical Storms** — fetches NOAA NHC and GDACS RSS every 15 minutes
- **Animated Pulse Markers** — magnitude/severity-scaled, colour-coded markers with expanding rings
- **Event Feed & Stats Panel** — live sidebar with recent events and connection status per data stream
- **Camera Focus** — clicking any event in the feed camera-animates the globe to that location
- **Layer Toggles** — show/hide each event type on the globe independently

---

## Architecture

```
earthpulse/
├── backend/          # FastAPI + SQLAlchemy + PostgreSQL
│   ├── src/app/
│   │   ├── api/      # REST + WebSocket routes
│   │   ├── core/     # Config, database session
│   │   ├── models/   # SQLAlchemy ORM models
│   │   ├── schemas/  # Pydantic schemas
│   │   ├── services/ # Data fetching & DB sync logic
│   │   └── workers/  # Background polling loops
│   └── alembic/      # Database migrations
└── frontend/         # React 19 + Vite + Three.js
    └── src/
        ├── api/       # HTTP client helpers
        ├── components/# Globe, panels, markers
        ├── hooks/     # WebSocket connection hooks
        ├── pages/     # Top-level route pages
        └── utils/     # Coordinate conversion
```

### Data Flow

1. Background **polling workers** fetch from public APIs on a schedule
2. New records are persisted to **PostgreSQL** via SQLAlchemy
3. New events are broadcast to all connected clients over **WebSockets**
4. The React frontend connects over WS on load, receives events in real time, and deduplicates/merges them with an initial HTTP fetch

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 7, Three.js, React Three Fiber, Tailwind CSS 4 |
| Backend | FastAPI, Uvicorn, SQLAlchemy 2, Alembic, Pydantic v2 |
| Database | PostgreSQL 16 |
| HTTP client | httpx (async) |
| Real-time | WebSockets (FastAPI native) |
| Containers | Docker, Docker Compose |

---

## Getting Started

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (recommended)
- **Or** Python ≥ 3.11 and Node.js ≥ 18 for local development

---

### With Docker Compose (recommended)

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost |
| Backend API | http://localhost:8000 |
| API docs (Swagger) | http://localhost:8000/docs |

On first start, run the database migrations:

```bash
docker compose exec backend alembic upgrade head
```

---

### Local Development

#### Backend

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Create a .env file
echo "DATABASE_URL=postgresql://earth_user:earth_password@localhost:5432/earthpulse" > src/.env

# Run migrations
alembic upgrade head

# Start the dev server (from backend/src/)
cd src
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`.  
Interactive docs: `http://localhost:8000/docs`

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The app will be available at `http://localhost:5173`.

> The frontend expects the backend at `http://localhost:8000` by default.  
> Override with `VITE_API_BASE_URL` and `VITE_WS_BASE_URL` environment variables.

---

## Environment Variables

### Backend

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | *(required)* | PostgreSQL connection string |
| `DEBUG` | `false` | Enable debug mode |
| `CORS_ORIGINS` | `["http://localhost:5173","http://localhost"]` | Allowed CORS origins (JSON array) |
| `EARTHQUAKE_POLL_INTERVAL_SECONDS` | `60` | USGS earthquake poll interval |
| `STORM_POLL_INTERVAL_SECONDS` | `900` | Storm poll interval (15 min) |
| `VOLCANIC_ACTIVITY_POLL_INTERVAL_SECONDS` | `300` | Volcanic activity poll interval (5 min) |

### Frontend (build-time)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend HTTP base URL |
| `VITE_WS_BASE_URL` | `ws://localhost:8000` | Backend WebSocket base URL |

---

## API Reference

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/earthquakes` | Last 100 earthquakes |
| `GET` | `/api/earthquakes/recent` | Last 20 earthquakes |
| `POST` | `/api/earthquakes/sync` | Trigger manual USGS sync |
| `GET` | `/api/storms` | All active storms |
| `GET` | `/api/volcanic-activity` | Recent volcanic activity |
| `WS` | `/api/ws/earthquakes` | Earthquake event stream |
| `WS` | `/api/ws/storms` | Storm event stream |
| `WS` | `/api/ws/volcanic-activity` | Volcanic activity event stream |

Full interactive documentation is available at `/docs` when the backend is running.

---

## Database Migrations

Migrations are managed with [Alembic](https://alembic.sqlalchemy.org/).

```bash
# Apply all pending migrations
alembic upgrade head

# Create a new migration
alembic revision --autogenerate -m "description"

# Roll back one migration
alembic downgrade -1
```

All commands should be run from the `backend/` directory.

---

## Data Sources

| Source | Data | Update cadence |
|---|---|---|
| [USGS Earthquake Hazards](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) | All earthquakes (last 24 h) | Every 60 s |
| [USGS HANS API](https://volcanoes.usgs.gov/hans-public/api) | US volcano notices | Every 5 min |
| [NOAA NHC](https://www.nhc.noaa.gov/CurrentStorms.json) | Atlantic/Pacific tropical cyclones | Every 15 min |
| [GDACS RSS](https://www.gdacs.org/xml/rss.xml) | Global tropical cyclones | Every 15 min |

All sources are free and require no API key.

---

## License

MIT
