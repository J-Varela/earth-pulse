from datetime import datetime, timezone
from typing import Any

import httpx

from sqlalchemy import select, and_

from app.models.volcanic_activity import VolcanicActivity
from app.core.database import SessionLocal

_HANSAPI = "https://volcanoes.usgs.gov/hans-public/api"
_HEADERS = {"User-Agent": "EarthPulse/1.0"}


class VolcanicActivityService:
    @staticmethod
    async def fetch_latest_volcanic_activity() -> list[dict[str, Any]]:
        """Fetch latest volcanic activity from USGS HANS API."""
        async with httpx.AsyncClient(timeout=15.0, headers=_HEADERS) as client:
            # Build a name -> {lat, lng, region} lookup from all US volcanoes
            us_resp = await client.get(f"{_HANSAPI}/volcano/getUSVolcanoes")
            us_resp.raise_for_status()
            us_volcanoes = us_resp.json()
            coord_lookup: dict[str, dict] = {}
            if isinstance(us_volcanoes, list):
                for v in us_volcanoes:
                    name = v.get("volcano_name", "")
                    if name:
                        coord_lookup[name.lower()] = {
                            "latitude": v.get("latitude"),
                            "longitude": v.get("longitude"),
                            "region": v.get("region", ""),
                        }

            # Fetch recent notices (last ~month)
            notices_resp = await client.get(f"{_HANSAPI}/notice/getRecentNotices")
            notices_resp.raise_for_status()
            notices = notices_resp.json()

        if not isinstance(notices, list):
            return []

        now = datetime.now(timezone.utc)
        activity_list: list[dict[str, Any]] = []

        for notice in notices:
            volcano_name = notice.get("volcanoes") or "Unknown"
            coords = coord_lookup.get(volcano_name.lower(), {})

            sent_utc_str = notice.get("sent_utc") or notice.get("sentUtc")
            try:
                eruption_time = datetime.strptime(sent_utc_str, "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
            except Exception:
                eruption_time = now

            activity = {
                "volcano_name": volcano_name,
                "location": coords.get("region") or notice.get("obs_fullname", ""),
                "latitude": coords.get("latitude"),
                "longitude": coords.get("longitude"),
                "activity_type": notice.get("notice_type_title") or notice.get("notice_category", ""),
                "alert_level": notice.get("color_code") or notice.get("alert_level") or "",
                "eruption_time": eruption_time,
                "last_update": now,
            }
            activity_list.append(activity)

        return activity_list

    @staticmethod
    def save_volcanic_activity(activity_data) -> list[VolcanicActivity]:
        db = SessionLocal()
        try:
            new_records: list[VolcanicActivity] = []
            for item in activity_data:
                existing = db.scalars(
                    select(VolcanicActivity).where(
                        and_(
                            VolcanicActivity.volcano_name == item["volcano_name"],
                            VolcanicActivity.eruption_time == item["eruption_time"],
                        )
                    )
                ).first()
                if existing:
                    continue
                volcanic_activity = VolcanicActivity(
                    volcano_name=item["volcano_name"],
                    location=item["location"],
                    latitude=item["latitude"],
                    longitude=item["longitude"],
                    activity_type=item["activity_type"],
                    alert_level=item["alert_level"],
                    eruption_time=item["eruption_time"],
                    last_update=item["last_update"],
                )
                db.add(volcanic_activity)
                new_records.append(volcanic_activity)
            db.commit()
            for record in new_records:
                db.refresh(record)
            return new_records
        finally:
            db.close()
