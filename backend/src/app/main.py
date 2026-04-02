import asyncio
import contextlib
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import settings
from app.workers.earthquake_poller import earthquake_polling_loop
from app.workers.storm_poller import storm_polling_loop
from app.workers.volcanic_activity_poller import volcanic_activity_polling_loop

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

poller_tasks: list[asyncio.Task] = []


@asynccontextmanager
async def lifespan(app: FastAPI):
    global poller_tasks

    logger.info("Starting EarthPulse API...")
    poller_tasks = [
        asyncio.create_task(earthquake_polling_loop()),
        asyncio.create_task(volcanic_activity_polling_loop()),
        asyncio.create_task(storm_polling_loop()),
    ]

    try:
        yield
    finally:
        logger.info("Shutting down EarthPulse API...")

        for task in poller_tasks:
            if task is not None:
                task.cancel()
                with contextlib.suppress(asyncio.CancelledError):
                    await task


app = FastAPI(
    title="EarthPulse API",
    version="0.1.0",
    description="Backend for the EarthPulse real-time breathing Earth visualization.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "EarthPulse backend is running"
    }