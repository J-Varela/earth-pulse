from fastapi import APIRouter

from app.api.routes.health import router as health_router
from app.api.routes.earthquakes import router as earthquakes_router
from app.api.routes.storms import router as storms_router
from app.api.routes.websocket import router as websocket_router
from app.api.routes.volcanic_activity import router as volcanic_activity_router

api_router = APIRouter(prefix="/api")

api_router.include_router(health_router, tags=["Health"])
api_router.include_router(earthquakes_router, prefix="/earthquakes", tags=["Earthquakes"])
api_router.include_router(websocket_router, tags=["WebSocket"])
api_router.include_router(volcanic_activity_router, prefix="/volcanic-activity", tags=["Volcanic Activity"])
api_router.include_router(storms_router, prefix="/storms", tags=["Storms"])