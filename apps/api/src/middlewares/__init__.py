from fastapi import FastAPI

from .cors import configure_cors, get_allowed_origins
from .security import BrowserSecurityMiddleware


def register_middlewares(app: FastAPI) -> None:
    allowed_origins = get_allowed_origins()
    # Add security middleware first so CORS wraps it as the outermost layer
    # and handles preflight OPTIONS responses with CORS headers.
    app.add_middleware(BrowserSecurityMiddleware, allowed_origins=allowed_origins)
    configure_cors(app, allowed_origins)


__all__ = [
    "BrowserSecurityMiddleware",
    "configure_cors",
    "get_allowed_origins",
    "register_middlewares",
]
