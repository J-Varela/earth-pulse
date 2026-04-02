from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class StormBase(BaseModel):
    storm_id: str
    name: str
    storm_type: Optional[str] = None
    category: Optional[int] = None
    latitude: float
    longitude: float
    wind_speed: Optional[float] = None
    pressure: Optional[float] = None
    movement_dir: Optional[int] = None
    movement_speed: Optional[float] = None
    basin: Optional[str] = None
    is_active: bool = True
    timestamp: Optional[datetime] = None
    last_update: Optional[datetime] = None


class StormCreate(StormBase):
    pass


class Storm(StormBase):
    id: int

    model_config = ConfigDict(from_attributes=True)
