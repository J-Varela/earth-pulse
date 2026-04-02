"""
Storm service — fetches active tropical cyclones from:
  • NOAA NHC  (Atlantic + East/Central Pacific)
  • GDACS API (global supplement)

Both are free, public, no API key required.
"""
from __future__ import annotations

import logging
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from typing import Any

import httpx

from sqlalchemy import select

from app.core.database import SessionLocal
from app.models.storm import Storm

logger = logging.getLogger(__name__)

_HEADERS = {"User-Agent": "EarthPulse/1.0 (educational project; github.com/earthpulse)"}

NHC_URL = "https://www.nhc.noaa.gov/CurrentStorms.json"
GDACS_RSS_URL = "https://www.gdacs.org/xml/rss.xml"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _wind_to_category(wind_knots: float | None) -> int | None:
    """Saffir-Simpson category from sustained wind speed in knots."""
    if wind_knots is None:
        return None
    if wind_knots >= 137:
        return 5
    if wind_knots >= 113:
        return 4
    if wind_knots >= 96:
        return 3
    if wind_knots >= 83:
        return 2
    if wind_knots >= 64:
        return 1
    return None  # Tropical Storm or weaker


def _classify_storm(wind_knots: float | None, code: str = "") -> str:
    """Return human-readable storm type from NHC classification code or wind speed."""
    c = code.strip().upper()
    _map = {
        "HU": "Hurricane",
        "TS": "Tropical Storm",
        "TD": "Tropical Depression",
        "SS": "Subtropical Storm",
        "SD": "Subtropical Depression",
        "EX": "Extratropical Cyclone",
        "TY": "Typhoon",
        "ST": "Super Typhoon",
        "TC": "Tropical Cyclone",
    }
    if c in _map:
        return _map[c]
    # Fall back to Saffir-Simpson
    if wind_knots is not None:
        if wind_knots >= 64:
            return "Hurricane"
        if wind_knots >= 34:
            return "Tropical Storm"
        return "Tropical Depression"
    return "Tropical System"


def _classify_from_gdacs_class(cls_str: str, wind: float | None) -> str:
    c = cls_str.lower()
    for kw in ("hurricane", "typhoon", "cyclone"):
        if kw in c:
            return "Hurricane" if "hurricane" in c else ("Typhoon" if "typhoon" in c else "Tropical Cyclone")
    if "tropical storm" in c:
        return "Tropical Storm"
    if "tropical depression" in c:
        return "Tropical Depression"
    return _classify_storm(wind)


def _parse_lat(s: str) -> float | None:
    s = s.strip().upper()
    try:
        if s.endswith("N"):
            return float(s[:-1])
        if s.endswith("S"):
            return -float(s[:-1])
        return float(s)
    except ValueError:
        return None


def _parse_lng(s: str) -> float | None:
    s = s.strip().upper()
    try:
        if s.endswith("E"):
            return float(s[:-1])
        if s.endswith("W"):
            return -float(s[:-1])
        return float(s)
    except ValueError:
        return None


def _basin_from_id(storm_id: str) -> str | None:
    prefix = storm_id[:2].upper() if len(storm_id) >= 2 else ""
    return {
        "AL": "Atlantic",
        "EP": "East Pacific",
        "CP": "Central Pacific",
        "WP": "West Pacific",
        "IO": "Indian Ocean",
        "SH": "Southern Hemisphere",
    }.get(prefix)


def _clean_name(name: str) -> str:
    for prefix in (
        "tropical cyclone ", "hurricane ", "typhoon ",
        "tropical storm ", "tropical depression ",
    ):
        if name.lower().startswith(prefix):
            return name[len(prefix):].strip().upper()
    return name.strip().upper()


# ---------------------------------------------------------------------------
# Data Sources
# ---------------------------------------------------------------------------

async def _fetch_nhc(client: httpx.AsyncClient) -> list[dict]:
    try:
        response = await client.get(NHC_URL)
        response.raise_for_status()
        data = response.json()
    except Exception as exc:
        logger.warning("NHC fetch failed: %s", exc)
        return []

    now = datetime.now(timezone.utc)
    results: list[dict] = []

    # The NHC JSON may use several key names; try them all.
    raw_list: list = []
    if isinstance(data, dict):
        raw_list = (
            data.get("activeCyclones")
            or data.get("activeStorms")
            or data.get("cyclones")
            or data.get("storms")
            or []
        )
    elif isinstance(data, list):
        raw_list = data

    for entry in raw_list:
        if not isinstance(entry, dict):
            continue

        # --- ID ---
        storm_id = (
            entry.get("atcfID")
            or entry.get("id")
            or entry.get("stormId")
            or entry.get("name", "UNKNOWN")
        )

        # --- Name ---
        name = entry.get("name") or entry.get("stormName") or storm_id

        # --- Classification ---
        classification = entry.get("classification") or entry.get("stormType") or ""

        # --- Wind (knots) ---
        try:
            wind_knots = float(entry.get("intensity") or entry.get("windSpeed") or entry.get("maxWind") or 0) or None
        except (TypeError, ValueError):
            wind_knots = None

        # --- Pressure (hPa) ---
        try:
            pressure = float(entry.get("pressure") or entry.get("minPressure") or 0) or None
        except (TypeError, ValueError):
            pressure = None

        # --- Coordinates ---
        lat = entry.get("latitudeNumeric") or entry.get("latitude")
        lng = entry.get("longitudeNumeric") or entry.get("longitude")
        if isinstance(lat, str):
            lat = _parse_lat(lat)
        if isinstance(lng, str):
            lng = _parse_lng(lng)
        try:
            lat = float(lat) if lat is not None else None
            lng = float(lng) if lng is not None else None
        except (TypeError, ValueError):
            lat = lng = None

        if lat is None or lng is None:
            continue

        # --- Movement ---
        try:
            movement_dir = int(entry.get("movementDir") or entry.get("heading") or 0) or None
        except (TypeError, ValueError):
            movement_dir = None
        try:
            movement_speed = float(entry.get("movementSpeed") or entry.get("speed") or 0) or None
        except (TypeError, ValueError):
            movement_speed = None

        # --- Timestamp ---
        ts_raw = entry.get("lastUpdate") or entry.get("timestamp")
        try:
            if isinstance(ts_raw, (int, float)):
                timestamp = datetime.fromtimestamp(ts_raw, tz=timezone.utc)
            elif isinstance(ts_raw, str):
                timestamp = datetime.fromisoformat(ts_raw.replace("Z", "+00:00"))
            else:
                timestamp = now
        except Exception:
            timestamp = now

        results.append({
            "storm_id": f"NHC-{storm_id}",
            "name": _clean_name(str(name)),
            "storm_type": _classify_storm(wind_knots, classification),
            "category": _wind_to_category(wind_knots),
            "latitude": lat,
            "longitude": lng,
            "wind_speed": wind_knots,
            "pressure": pressure,
            "movement_dir": movement_dir,
            "movement_speed": movement_speed,
            "basin": _basin_from_id(str(storm_id)),
            "is_active": True,
            "timestamp": timestamp,
            "last_update": now,
        })

    return results


async def _fetch_gdacs(client: httpx.AsyncClient) -> list[dict]:
    """Parse GDACS RSS feed for active tropical cyclone events."""
    try:
        response = await client.get(GDACS_RSS_URL)
        response.raise_for_status()
        raw = response.text
    except Exception as exc:
        logger.warning("GDACS RSS fetch failed: %s", exc)
        return []

    ns = {
        "gdacs": "http://www.gdacs.org",
        "geo": "http://www.w3.org/2003/01/geo/wgs84_pos#",
        "georss": "http://www.georss.org/georss",
    }

    try:
        root = ET.fromstring(raw)
    except ET.ParseError as exc:
        logger.warning("GDACS RSS XML parse error: %s", exc)
        return []

    now = datetime.now(timezone.utc)
    results: list[dict] = []

    for item in root.findall(".//item"):
        etype = item.findtext("gdacs:eventtype", namespaces=ns)
        if etype != "TC":
            continue

        event_id = item.findtext("gdacs:eventid", namespaces=ns) or ""
        name = item.findtext("gdacs:eventname", namespaces=ns) or f"TC-{event_id}"
        is_current = (item.findtext("gdacs:iscurrent", namespaces=ns) or "false").lower() == "true"

        # Coordinates — prefer geo:Point children, fall back to georss:point
        lat_text = item.findtext("geo:Point/geo:lat", namespaces=ns)
        lng_text = item.findtext("geo:Point/geo:long", namespaces=ns)
        if lat_text is None or lng_text is None:
            # georss:point is "lat lng"
            georss_pt = item.findtext("georss:point", namespaces=ns) or ""
            parts = georss_pt.strip().split()
            if len(parts) == 2:
                lat_text, lng_text = parts[0], parts[1]
        try:
            lat = float(lat_text)
            lng = float(lng_text)
        except (TypeError, ValueError):
            continue

        # Wind speed from severity text, e.g. "... maximum wind speed of 74 km/h"
        severity_text = item.findtext("gdacs:severity", namespaces=ns) or ""
        wind_knots: float | None = None
        m = re.search(r"(\d+(?:\.\d+)?)\s*km/h", severity_text, re.IGNORECASE)
        if m:
            wind_kmh = float(m.group(1))
            wind_knots = round(wind_kmh * 0.539957, 1)

        # Storm type from severity text prefix
        storm_type = _classify_from_gdacs_class(severity_text, wind_knots)

        # Basin from description
        desc = item.findtext("description") or ""
        basin: str | None = None
        basin_map = {
            "NWPacific": "NW Pacific", "NEPacific": "NE Pacific",
            "NIndian": "N Indian Ocean", "SWIndian": "SW Indian Ocean",
            "SEIndian": "SE Indian Ocean", "SPacific": "S Pacific",
            "NAtlantic": "N Atlantic",
        }
        for key, label in basin_map.items():
            if key.lower() in desc.lower():
                basin = label
                break

        # Timestamp from fromdate
        from_date_str = item.findtext("gdacs:fromdate", namespaces=ns) or ""
        try:
            timestamp = datetime.strptime(from_date_str, "%a, %d %b %Y %H:%M:%S %Z").replace(tzinfo=timezone.utc)
        except Exception:
            timestamp = now

        # Only include items not older than 7 days (for inactive/recent storms)
        age_days = (now - timestamp).days
        if not is_current and age_days > 7:
            continue

        results.append({
            "storm_id": f"GDACS-{event_id}",
            "name": _clean_name(str(name)),
            "storm_type": storm_type,
            "category": _wind_to_category(wind_knots),
            "latitude": lat,
            "longitude": lng,
            "wind_speed": wind_knots,
            "pressure": None,
            "movement_dir": None,
            "movement_speed": None,
            "basin": basin,
            "is_active": is_current,
            "timestamp": timestamp,
            "last_update": now,
        })

    return results


# ---------------------------------------------------------------------------
# Public service class
# ---------------------------------------------------------------------------

class StormService:
    @staticmethod
    async def fetch_latest_storms() -> list[dict]:
        """Fetch active tropical cyclones from NHC and GDACS."""
        async with httpx.AsyncClient(timeout=15.0, headers=_HEADERS) as client:
            nhc = await _fetch_nhc(client)
            gdacs = await _fetch_gdacs(client)
        logger.info("Storms fetched — NHC: %d, GDACS: %d", len(nhc), len(gdacs))
        return nhc + gdacs

    @staticmethod
    def save_storms(storm_data: list[dict]) -> list[Storm]:
        """Upsert storm records; returns all touched records (new or updated)."""
        db = SessionLocal()
        try:
            touched: list[Storm] = []
            for item in storm_data:
                existing = db.scalars(
                    select(Storm).where(Storm.storm_id == item["storm_id"])
                ).first()
                if existing:
                    # Update position and metadata in place
                    for field, value in item.items():
                        setattr(existing, field, value)
                    touched.append(existing)
                else:
                    storm = Storm(**item)
                    db.add(storm)
                    touched.append(storm)

            db.commit()
            for record in touched:
                db.refresh(record)
            return touched
        finally:
            db.close()
