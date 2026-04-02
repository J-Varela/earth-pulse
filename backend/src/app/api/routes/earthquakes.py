from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.earthquake import EarthquakeResponse, EarthquakeSyncResponse
from app.services.usgs_service import (
    get_recent_earthquakes_from_db,
    sync_usgs_earthquakes,
)

router = APIRouter()


@router.get("/", response_model=list[EarthquakeResponse])
def get_earthquakes(db: Session = Depends(get_db)):
    return get_recent_earthquakes_from_db(db, limit=100)


@router.get("/recent", response_model=list[EarthquakeResponse])
def get_recent_earthquakes(db: Session = Depends(get_db)):
    return get_recent_earthquakes_from_db(db, limit=20)


@router.post("/sync", response_model=EarthquakeSyncResponse)
async def sync_earthquakes(db: Session = Depends(get_db)):
    result = await sync_usgs_earthquakes(db)
    return result