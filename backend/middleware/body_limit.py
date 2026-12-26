"""Refuse oversized request bodies while they stream in.

FastAPI reads the whole body before sign-in or rate limits run, so without this anyone
could exhaust the server's memory with one large upload."""
from starlette.responses import JSONResponse

MESSAGE = "That upload is too large. Resumes must be under 5MB."


class BodyLimitMiddleware:
    def __init__(self, app, max_bytes: int):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        reject = JSONResponse({"detail": MESSAGE}, status_code=413)
        length = dict(scope["headers"]).get(b"content-length", b"")
        if length.isdigit() and int(length) > self.max_bytes:
            return await reject(scope, receive, send)

        received = 0
        too_large = False

        async def counted_receive():
            # Chunked uploads carry no Content-Length, so count what actually arrives.
            nonlocal received, too_large
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > self.max_bytes:
                    too_large = True
                    return {"type": "http.disconnect"}  # the app stops reading
            return message

        async def guarded_send(message):
            if not too_large:
                await send(message)

        try:
            await self.app(scope, counted_receive, guarded_send)
        except Exception:
            if not too_large:
                raise
        if too_large:
            await reject(scope, receive, send)
