import os

from fastapi import Request
from slowapi import Limiter


def user_key(request: Request) -> str:
    """Limit per signed-in user. Every limited route requires sign-in, and X-Forwarded-For
    can't be used because the client chooses what it says."""
    uid = getattr(request.state, "uid", None)
    if uid:
        return f"user:{uid}"
    return request.client.host if request.client else "unknown"


def analyze_limit() -> str:
    """Scans per user. The daily cap protects the shared AI quota; counts reset if the server restarts."""
    return f"10/minute;{os.getenv('DAILY_SCAN_LIMIT', '30')}/day"


limiter = Limiter(key_func=user_key)
