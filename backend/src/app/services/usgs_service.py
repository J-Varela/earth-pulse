from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import httpx
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.earthquake import Earthquake
from app.schemas.earthquake import EarthquakeCreate


def convert_epoch_ms_to_datetime(epoch_ms: int | float | None) -> datetime | None:
    if epoch_ms is None:
        return None
    return datetime.fromtimestamp(epoch_ms / 1000, tz=UTC)


def parse_usgs_feature(feature: dict[str, Any]) -> EarthquakeCreate | None:
    properties = feature.get("properties", {})
    geometry = feature.get("geometry", {})
    coordinates = geometry.get("coordinates", [])

    if len(coordinates) < 3:
        return None

    longitude = coordinates[0]
    latitude = coordinates[1]
    depth = coordinates[2]

    usgs_id = feature.get("id")
    if not usgs_id:
        return None

    return EarthquakeCreate(
        usgs_id=usgs_id,
        place=properties.get("place"),
        magnitude=properties.get("mag"),
        time=convert_epoch_ms_to_datetime(properties.get("time")),
        latitude=latitude,
        longitude=longitude,
        depth=depth,
    )


async def fetch_usgs_earthquakes() -> list[EarthquakeCreate]:
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(settings.usgs_all_day_url)
        response.raise_for_status()
        payload = response.json()

    features = payload.get("features", [])
    parsed: list[EarthquakeCreate] = []

    for feature in features:
        quake = parse_usgs_feature(feature)
        if quake is not None:
            parsed.append(quake)

    return parsed


def insert_earthquake(db: Session, quake_in: EarthquakeCreate) -> Earthquake:
    quake = Earthquake(
        usgs_id=quake_in.usgs_id,
        place=quake_in.place,
        magnitude=quake_in.magnitude,
        time=quake_in.time,
        latitude=quake_in.latitude,
        longitude=quake_in.longitude,
        depth=quake_in.depth,
    )
    db.add(quake)
    return quake


async def sync_usgs_earthquakes(
    db: Session, *, return_new_records: bool = False
) -> dict[str, Any]:
    """Sync earthquakes from USGS API to database.
    
    Args:
        db: Database session
        return_new_records: If True, return newly inserted Earthquake objects
        
    Returns:
        Dictionary with sync statistics and optionally new_records list
    """
    earthquakes = await fetch_usgs_earthquakes()

    fetched = len(earthquakes)
    inserted = 0
    skipped = 0
    new_records: list[Earthquake] = []

    incoming_ids = [q.usgs_id for q in earthquakes]

    if incoming_ids:
        existing_stmt = select(Earthquake.usgs_id).where(Earthquake.usgs_id.in_(incoming_ids))
        existing_ids = set(db.scalars(existing_stmt).all())
    else:
        existing_ids = set()

    for quake_in in earthquakes:
        if quake_in.usgs_id in existing_ids:
            skipped += 1
            continue

        quake = insert_earthquake(db, quake_in)
        if return_new_records:
            new_records.append(quake)
        inserted += 1

    db.commit()

    if return_new_records:
        for quake in new_records:
            db.refresh(quake)

    result: dict[str, Any] = {
        "fetched": fetched,
        "inserted": inserted,
        "skipped": skipped,
        "message": "USGS earthquake sync completed",
    }
    
    if return_new_records:
        result["new_records"] = new_records
    
    return result


def get_recent_earthquakes_from_db(db: Session, limit: int = 20) -> list[Earthquake]:
    stmt = select(Earthquake).order_by(desc(Earthquake.time)).limit(limit)
    return db.scalars(stmt).all()