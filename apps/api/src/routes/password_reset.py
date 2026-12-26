import asyncio
import hashlib
import logging
import secrets
import smtplib
import ssl
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import hash_password_async
from core.config import settings
from core.database import get_async_db
from models.auth import PasswordResetToken
from models.user import User
from schemas.user import ForgotPasswordRequest, ResetPasswordRequest
from services.auth import clear_session_cookie

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["Password reset"])
GENERIC_RESET_DETAIL = (
    "If an account exists for that email, password reset instructions will be sent."
)


def _smtp_is_configured() -> bool:
    return bool(
        settings.SMTP_HOST
        and settings.SMTP_FROM_EMAIL
        and (
            (settings.SMTP_USERNAME and settings.SMTP_PASSWORD)
            or (not settings.SMTP_USERNAME and not settings.SMTP_PASSWORD)
        )
    )


def _send_reset_email(email: str, reset_url: str) -> None:
    message = EmailMessage()
    message["Subject"] = "Reset your AttendFlow password"
    message["From"] = settings.SMTP_FROM_EMAIL
    message["To"] = email
    message.set_content(
        "A password reset was requested for your AttendFlow account.\n\n"
        f"Reset your password using this link: {reset_url}\n\n"
        "This link expires in "
        f"{settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes. "
        "If you did not request this change, you can ignore this email."
    )

    context = ssl.create_default_context()
    if settings.SMTP_USE_SSL:
        with smtplib.SMTP_SSL(
            settings.SMTP_HOST,
            settings.SMTP_PORT,
            timeout=10,
            context=context,
        ) as client:
            if settings.SMTP_USERNAME:
                client.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD or "")
            client.send_message(message)
        return

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as client:
        if settings.SMTP_STARTTLS:
            client.starttls(context=context)
        if settings.SMTP_USERNAME:
            client.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD or "")
        client.send_message(message)


@router.post("/forgot-password", status_code=status.HTTP_202_ACCEPTED)
async def forgot_password(
    payload: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_async_db),
):
    if not _smtp_is_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset email delivery is not configured.",
        )

    result = await db.execute(
        select(User).where(func.lower(User.email) == payload.email.lower())
    )
    user = result.scalar_one_or_none()
    if user is None:
        return {"detail": GENERIC_RESET_DETAIL}

    now = datetime.now(UTC)
    raw_token = secrets.token_urlsafe(32)
    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=hashlib.sha256(raw_token.encode("utf-8")).hexdigest(),
        expires_at=now + timedelta(minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES),
    )
    db.add(reset_token)
    await db.commit()

    query = urlencode({"token": raw_token})
    reset_url = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?{query}"
    try:
        await asyncio.to_thread(_send_reset_email, user.email, reset_url)
    except (OSError, smtplib.SMTPException):
        logger.exception("Unable to deliver password reset email")
        reset_token.used_at = datetime.now(UTC)
        await db.commit()

    return {"detail": GENERIC_RESET_DETAIL}


@router.post("/reset-password")
async def reset_password(
    payload: ResetPasswordRequest,
    response: Response,
    db: AsyncSession = Depends(get_async_db),
):
    token_hash = hashlib.sha256(payload.token.encode("utf-8")).hexdigest()
    reset_token = await db.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.used_at.is_(None),
            PasswordResetToken.expires_at > datetime.now(UTC),
        )
    )
    if reset_token is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has expired.",
        )

    user = await db.get(User, reset_token.user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has expired.",
        )

    user.password = await hash_password_async(payload.new_password)
    user.token_version += 1
    reset_token.used_at = datetime.now(UTC)
    await db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
        )
        .values(used_at=datetime.now(UTC))
    )
    await db.commit()
    clear_session_cookie(response)
    return {"detail": "Password updated. Sign in with your new password."}
