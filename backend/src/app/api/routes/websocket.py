from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services.stream_manager import manager, storm_manager, volcanic_manager

router = APIRouter()


@router.websocket("/ws/earthquakes")
async def earthquakes_websocket(websocket: WebSocket):
    await manager.connect(websocket)

    try:
        await manager.send_personal_message(
            {
                "type": "connection",
                "event": "connected",
                "message": "Connected to EarthPulse earthquake stream",
            },
            websocket,
        )

        while True:
            await websocket.receive_text()

            await manager.send_personal_message(
                {
                    "type": "heartbeat",
                    "event": "pong",
                },
                websocket,
            )

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)


@router.websocket("/ws/volcanic-activity")
async def volcanic_activity_websocket(websocket: WebSocket):
    await volcanic_manager.connect(websocket)

    try:
        await volcanic_manager.send_personal_message(
            {
                "type": "connection",
                "event": "connected",
                "message": "Connected to EarthPulse volcanic activity stream",
            },
            websocket,
        )

        while True:
            await websocket.receive_text()

            await volcanic_manager.send_personal_message(
                {
                    "type": "heartbeat",
                    "event": "pong",
                },
                websocket,
            )

    except WebSocketDisconnect:
        volcanic_manager.disconnect(websocket)
    except Exception:
        volcanic_manager.disconnect(websocket)


@router.websocket("/ws/storms")
async def storms_websocket(websocket: WebSocket):
    await storm_manager.connect(websocket)

    try:
        await storm_manager.send_personal_message(
            {
                "type": "connection",
                "event": "connected",
                "message": "Connected to EarthPulse storm stream",
            },
            websocket,
        )

        while True:
            await websocket.receive_text()

            await storm_manager.send_personal_message(
                {
                    "type": "heartbeat",
                    "event": "pong",
                },
                websocket,
            )

    except WebSocketDisconnect:
        storm_manager.disconnect(websocket)
    except Exception:
        storm_manager.disconnect(websocket)