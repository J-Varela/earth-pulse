from datetime import datetime
from pydantic import BaseModel, ConfigDict


class EarthquakeBase(BaseModel):
    usgs_id: str
    place: str | None = None
    magnitude: float | None = None
    time: datetime | None = None
    latitude: float
    longitude: float
    depth: float | None = None

class EarthquakeCreate(EarthquakeBase):
    pass


class EarthquakeResponse(EarthquakeBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class EarthquakeSyncResponse(BaseModel):
    fetched: int
    inserted: int
    skipped: int
    message: str 
    