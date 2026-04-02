import asyncio
import logging

from app.core.config import settings
from app.schemas.storm import Storm as StormSchema
from app.services.stream_manager import storm_manager
from app.services.storm_service import StormService

logger = logging.getLogger(__name__)


async def broadcast_storms(records: list) -> None:
    for record in records:
        payload = {
            "type": "storm",
            "event": "storm_update",
            "data": StormSchema.model_validate(record).model_dump(mode="json"),
        }
        await storm_manager.broadcast(payload)


async def storm_polling_loop() -> None:
    logger.info(
        "Storm polling loop started with interval=%s seconds",
        settings.storm_poll_interval_seconds,
    )

    while True:
        try:
            storm_data = await StormService.fetch_latest_storms()
            records = StormService.save_storms(storm_data)
            if records:
                await broadcast_storms(records)
                logger.info("Storms: %d records broadcast", len(records))
        except Exception as exc:
            logger.exception("Error in storm polling loop: %s", exc)

        await asyncio.sleep(settings.storm_poll_interval_seconds)
