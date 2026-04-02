import asyncio
import logging

from app.core.config import settings
from app.schemas.volcanic_activity import VolcanicActivity as VolcanicActivitySchema
from app.services.stream_manager import volcanic_manager
from app.services.volcanic_activity_service import VolcanicActivityService

logger = logging.getLogger(__name__)


async def broadcast_new_volcanic_activity(new_records: list) -> None:
    for record in new_records:
        payload = {
            "type": "volcanic_activity",
            "event": "new_volcanic_activity",
            "data": VolcanicActivitySchema.model_validate(record).model_dump(mode="json"),
        }
        await volcanic_manager.broadcast(payload)


async def volcanic_activity_polling_loop() -> None:
    logger.info(
        "Volcanic activity polling loop started with interval=%s seconds",
        settings.volcanic_activity_poll_interval_seconds,
    )

    while True:
        try:
            activity_data = await VolcanicActivityService.fetch_latest_volcanic_activity()
            new_records = VolcanicActivityService.save_volcanic_activity(activity_data)
            if new_records:
                await broadcast_new_volcanic_activity(new_records)
                logger.info("Volcanic activity: %s new records broadcast", len(new_records))
        except Exception as exc:
            logger.exception("Error in volcanic activity polling loop: %s", exc)

        await asyncio.sleep(settings.volcanic_activity_poll_interval_seconds)
