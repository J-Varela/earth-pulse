from __future__ import annotations

import asyncio
import logging

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.schemas.earthquake import EarthquakeResponse
from app.services.stream_manager import manager
from app.services.usgs_service import sync_usgs_earthquakes

logger = logging.getLogger(__name__)


async def broadcast_new_earthquakes(new_records: list) -> None:
    for quake in new_records:
        payload = {
            "type": "earthquake",
            "event": "new_earthquake",
            "data": EarthquakeResponse.model_validate(quake).model_dump(mode="json"),
        }
        await manager.broadcast(payload)


async def earthquake_polling_loop() -> None:
    logger.info(
        "Earthquake polling loop started with interval=%s seconds",
        settings.earthquake_poll_interval_seconds,
    )

    while True:
        db: Session = SessionLocal()
        try:
            result = await sync_usgs_earthquakes(db, return_new_records=True)
            inserted = result["inserted"]
            fetched = result["fetched"]
            skipped = result["skipped"]
            new_records = result["new_records"]

            logger.info(
                "USGS sync complete | fetched=%s inserted=%s skipped=%s",
                fetched,
                inserted,
                skipped,
            )

            if new_records:
                await broadcast_new_earthquakes(new_records)

        except Exception as exc:
            logger.exception("Error in earthquake polling loop: %s", exc)
        finally:
            db.close()

        await asyncio.sleep(settings.earthquake_poll_interval_seconds)