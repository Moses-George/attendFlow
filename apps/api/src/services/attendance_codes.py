import hashlib
import hmac
from datetime import UTC, datetime
from uuid import UUID

from core.config import settings

CODE_WINDOW_SECONDS = 20


def _session_key(session_id: UUID) -> bytes:
    master_secret = settings.ATTENDANCE_CODE_SECRET or settings.SECRET_KEY
    return hmac.new(
        master_secret.encode("utf-8"),
        f"attendflow:attendance-session:{session_id}".encode("ascii"),
        hashlib.sha256,
    ).digest()


def code_for_window(session_id: UUID, window: int) -> str:
    digest = hmac.new(
        _session_key(session_id),
        str(window).encode("ascii"),
        hashlib.sha256,
    ).digest()
    value = int.from_bytes(digest[:4], "big") % 1_000_000
    return f"{value:06d}"


def current_code(session_id: UUID, now: datetime | None = None) -> tuple[str, datetime]:
    instant = now or datetime.now(UTC)
    window = int(instant.timestamp()) // CODE_WINDOW_SECONDS
    expires_at = datetime.fromtimestamp(
        (window + 1) * CODE_WINDOW_SECONDS,
        tz=UTC,
    )
    return code_for_window(session_id, window), expires_at


def verify_code(session_id: UUID, submitted: str, now: datetime | None = None) -> bool:
    if len(submitted) != 6 or not submitted.isascii() or not submitted.isdigit():
        return False
    instant = now or datetime.now(UTC)
    window = int(instant.timestamp()) // CODE_WINDOW_SECONDS
    return any(
        hmac.compare_digest(submitted, code_for_window(session_id, valid_window))
        for valid_window in (window, window - 1)
    )
