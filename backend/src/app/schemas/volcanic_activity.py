from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class VolcanicActivityBase(BaseModel):
    volcano_name: str
    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    activity_type: Optional[str] = None
    alert_level: Optional[str] = None
    eruption_time: Optional[datetime] = None
    last_update: Optional[datetime] = None


class VolcanicActivityCreate(VolcanicActivityBase):
    pass


class VolcanicActivity(VolcanicActivityBase):
    id: int

    model_config = ConfigDict(from_attributes=True)
