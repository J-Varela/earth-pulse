from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "EarthPulse API"
    app_version: str = "0.1.0"
    debug: bool = False

    # Database configuration - must be provided via environment variables
    database_url: str = ""

    cors_origins: list[str] = ["http://localhost:5173", "http://localhost"]

    usgs_all_day_url: str = (
        "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson"
    )

    earthquake_poll_interval_seconds: int = 60
    storm_poll_interval_seconds: int = 900
    volcanic_activity_poll_interval_seconds: int = 300

    @field_validator("debug", mode="before")
    @classmethod
    def parse_debug_value(cls, value):
        if isinstance(value, str):
            normalized = value.strip().lower()
            if normalized in {"1", "true", "yes", "on", "debug", "development", "dev"}:
                return True
            if normalized in {"0", "false", "no", "off", "release", "production", "prod"}:
                return False
        return value

    @field_validator("database_url")
    @classmethod
    def database_url_must_be_set(cls, v: str) -> str:
        if not v:
            raise ValueError("DATABASE_URL environment variable must be set")
        return v

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
