from sqlalchemy import Column, Integer, String, Float, DateTime
from app.core.database import Base


class VolcanicActivity(Base):
    __tablename__ = "volcanic_activity"

    id = Column(Integer, primary_key=True, index=True)
    volcano_name = Column(String, index=True)
    location = Column(String, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    activity_type = Column(String, nullable=True)
    alert_level = Column(String, nullable=True)
    eruption_time = Column(DateTime(timezone=True), nullable=True)
    last_update = Column(DateTime(timezone=True), nullable=True)
