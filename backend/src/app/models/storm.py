from sqlalchemy import Boolean, Column, Float, Integer, String, DateTime

from app.core.database import Base


class Storm(Base):
    __tablename__ = "storms"

    id = Column(Integer, primary_key=True, index=True)
    storm_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, index=True)
    storm_type = Column(String, nullable=True)   # Hurricane / Tropical Storm / etc.
    category = Column(Integer, nullable=True)    # 1-5 (Saffir-Simpson), None for sub-hurricane
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    wind_speed = Column(Float, nullable=True)    # knots
    pressure = Column(Float, nullable=True)      # hPa / mb
    movement_dir = Column(Integer, nullable=True)   # degrees from north
    movement_speed = Column(Float, nullable=True)   # knots
    basin = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    timestamp = Column(DateTime(timezone=True), nullable=True)
    last_update = Column(DateTime(timezone=True), nullable=False)
