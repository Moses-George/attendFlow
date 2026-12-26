from typing import Any

from fastapi import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import create_access_token
from core.config import settings
from models.auth import StudentConsent, WebAuthnCredential
from models.user import User
from schemas.user import AuthNextStep, StudentSetupStep, UserResponse, UserRole

SESSION_COOKIE_NAME = "attendflow_access_token"


async def get_student_setup_state(
    db: AsyncSession, user: User
) -> dict[str, Any]:
    if "student" not in user.roles:
        return {
            "student_setup_required": False,
            "student_setup_step": None,
            "device_linked": False,
            "consent_type": None,
            "face_setup_completed": False,
        }

    credential = await db.scalar(
        select(WebAuthnCredential.id)
        .where(WebAuthnCredential.user_id == user.id)
        .limit(1)
    )
    consent = await db.scalar(
        select(StudentConsent)
        .where(StudentConsent.user_id == user.id)
        .limit(1)
    )

    device_linked = credential is not None
    consent_type = consent.consent_type if consent else None
    face_setup_completed = bool(consent and consent.face_setup_completed)

    step: StudentSetupStep | None = None
    if not device_linked:
        step = "device"
    elif consent is None:
        step = "consent"
    elif consent_type == "optional_face" and not face_setup_completed:
        step = "camera"

    return {
        "student_setup_required": step is not None,
        "student_setup_step": step,
        "device_linked": device_linked,
        "consent_type": consent_type,
        "face_setup_completed": face_setup_completed,
    }


def user_response(
    user: User,
    *,
    active_role: UserRole | None = None,
    setup_state: dict[str, Any] | None = None,
) -> UserResponse:
    return UserResponse.model_validate(user).model_copy(
        update={"active_role": active_role, **(setup_state or {})}
    )


def login_next_step(
    user: User,
    setup_state: dict[str, Any],
    active_role: UserRole | None,
) -> AuthNextStep:
    if len(user.roles) > 1 and active_role is None:
        return "workspace_selection"
    if active_role == "student" and setup_state["student_setup_required"]:
        return "student_setup"
    return "dashboard"


def set_session_cookie(
    response: Response, user: User, active_role: UserRole | None
) -> None:
    token = create_access_token(
        {
            "sub": str(user.id),
            "token_version": user.token_version,
            "active_role": active_role,
        }
    )
    response.set_cookie(
        SESSION_COOKIE_NAME,
        token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        httponly=True,
        secure=settings.SESSION_COOKIE_SECURE,
        samesite=settings.SESSION_COOKIE_SAMESITE,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        SESSION_COOKIE_NAME,
        httponly=True,
        secure=settings.SESSION_COOKIE_SECURE,
        samesite=settings.SESSION_COOKIE_SAMESITE,
        path="/",
    )
