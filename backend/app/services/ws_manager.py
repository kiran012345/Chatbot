"""Authenticated WebSocket connection manager for real-time user notifications."""

import asyncio
import logging
import threading
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class NotificationWSManager:
    """Tracks active WebSocket connections keyed by authenticated user_id."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._connections: dict[str, set[WebSocket]] = {}
        self._loop: asyncio.AbstractEventLoop | None = None

    def set_event_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    async def connect(self, user_id: str, websocket: WebSocket) -> None:
        self._loop = asyncio.get_running_loop()
        await websocket.accept()
        with self._lock:
            self._connections.setdefault(user_id, set()).add(websocket)

    def disconnect(self, user_id: str, websocket: WebSocket) -> None:
        with self._lock:
            sockets = self._connections.get(user_id)
            if not sockets:
                return
            sockets.discard(websocket)
            if not sockets:
                self._connections.pop(user_id, None)

    async def send_to_user(self, user_id: str, payload: dict) -> None:
        with self._lock:
            targets = list(self._connections.get(user_id, set()))

        stale: list[WebSocket] = []
        for ws in targets:
            try:
                await ws.send_json(payload)
            except Exception:
                stale.append(ws)

        for ws in stale:
            self.disconnect(user_id, ws)

    def dispatch_to_user_threadsafe(self, user_id: str, payload: dict) -> None:
        """Schedule WebSocket push safely from synchronous FastAPI route handlers."""
        loop = self._loop
        if loop is None or loop.is_closed():
            return
        with self._lock:
            has_clients = bool(self._connections.get(user_id))
        if not has_clients:
            return
        try:
            asyncio.run_coroutine_threadsafe(self.send_to_user(user_id, payload), loop)
        except Exception:
            logger.debug("Could not dispatch WebSocket notification.")


ws_manager = NotificationWSManager()
