import json
import logging
import uuid
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from webauthn import generate_registration_options, verify_registration_response
from webauthn.helpers import base64url_to_bytes, bytes_to_base64url, options_to_json
from webauthn.helpers.exceptions import WebAuthnException
from webauthn.helpers.structs import (
    AuthenticatorAttachment,
    AuthenticatorSelectionCriteria,
    PublicKeyCredentialDescriptor,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from core.config import settings
from core.auth import get_current_user
from core.database import get_async_db
from models.auth import (
    ConsentAuditEvent,
    DeviceRecoveryRequest,
    StudentConsent,
    WebAuthnChallenge,
    WebAuthnCredential,
)
from models.user import User
from schemas.user import (
    DeviceRecoveryRequestCreate,
    StudentConsentRequest,
    WebAuthnRegistrationVerifyRequest,
)
from services.auth import get_student_setup_state

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/students", tags=["Student setup"])


def _require_student(request: Request, user: User) -> None:
    if (
        "student" not in user.roles
        or getattr(request.state, "active_role", None) != "student"
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Select the student workspace to continue.",
        )


@router.post("/webauthn/register/options")
async def get_device_registration_options(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_student(request, current_user)
    linked_credential = await db.scalar(
        select(WebAuthnCredential.id)
        .where(WebAuthnCredential.user_id == current_user.id)
        .limit(1)
    )
    if linked_credential is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A phone is already linked. Request a replacement through your school.",
        )

    options = generate_registration_options(
        rp_id=settings.WEBAUTHN_RP_ID,
        rp_name=settings.WEBAUTHN_RP_NAME,
        user_id=current_user.id.bytes,
        user_name=current_user.email,
        user_display_name=current_user.email,
        authenticator_selection=AuthenticatorSelectionCriteria(
            authenticator_attachment=AuthenticatorAttachment.PLATFORM,
            resident_key=ResidentKeyRequirement.PREFERRED,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )
    challenge = WebAuthnChallenge(
        user_id=current_user.id,
        challenge=bytes_to_base64url(options.challenge),
        purpose="registration",
        expires_at=datetime.now(UTC) + timedelta(minutes=5),
    )
    db.add(challenge)
    await db.commit()
    return {
        "challenge_id": str(challenge.id),
        "options": json.loads(options_to_json(options)),
    }


@router.post("/webauthn/register/verify", status_code=status.HTTP_201_CREATED)
async def verify_device_registration(
    payload: WebAuthnRegistrationVerifyRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_student(request, current_user)
    challenge = await db.scalar(
        select(WebAuthnChallenge).where(
            WebAuthnChallenge.id == payload.challenge_id,
            WebAuthnChallenge.user_id == current_user.id,
            WebAuthnChallenge.purpose == "registration",
            WebAuthnChallenge.expires_at > datetime.now(UTC),
        )
    )
    if challenge is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The phone-link request expired. Please try again.",
        )

    try:
        verification = verify_registration_response(
            credential=payload.credential,
            expected_challenge=base64url_to_bytes(challenge.challenge),
            expected_rp_id=settings.WEBAUTHN_RP_ID,
            expected_origin=(settings.WEBAUTHN_ORIGIN or settings.FRONTEND_URL).rstrip(
                "/"
            ),
            require_user_verification=True,
        )
    except (WebAuthnException, ValueError) as error:
        await db.delete(challenge)
        await db.commit()
        logger.info("WebAuthn phone registration rejected: %s", type(error).__name__)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="We couldn’t link this phone. Please try again.",
        ) from error

    if not verification.user_verified:
        await db.delete(challenge)
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Confirm the phone’s screen lock to finish linking.",
        )

    transports_value = payload.credential.get("transports", [])
    transports = (
        [item for item in transports_value if isinstance(item, str)]
        if isinstance(transports_value, list)
        else []
    )
    db.add(
        WebAuthnCredential(
            user_id=current_user.id,
            credential_id=bytes_to_base64url(verification.credential_id),
            public_key=bytes_to_base64url(verification.credential_public_key),
            sign_count=verification.sign_count,
            transports=transports,
            device_name=payload.device_name,
        )
    )
    await db.delete(challenge)
    try:
        await db.commit()
    except IntegrityError as error:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This phone is already linked to an AttendFlow account.",
        ) from error

    return {"detail": "Phone linked successfully.", "device_linked": True}


@router.put("/consent")
async def save_attendance_consent(
    payload: StudentConsentRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_student(request, current_user)
    device_linked = await db.scalar(
        select(WebAuthnCredential.id)
        .where(WebAuthnCredential.user_id == current_user.id)
        .limit(1)
    )
    if device_linked is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Link your phone before choosing attendance options.",
        )

    consent = await db.scalar(
        select(StudentConsent).where(StudentConsent.user_id == current_user.id)
    )
    previous_type = consent.consent_type if consent else None
    if consent is None:
        consent = StudentConsent(
            user_id=current_user.id,
            consent_type=payload.consent_type,
            consent_version=payload.consent_version,
            face_setup_completed=False,
        )
        db.add(consent)
    else:
        consent.consent_type = payload.consent_type
        consent.consent_version = payload.consent_version
        consent.face_setup_completed = False

    db.add(
        ConsentAuditEvent(
            user_id=current_user.id,
            consent_type=payload.consent_type,
            consent_version=payload.consent_version,
            action=(
                "withdrawn"
                if previous_type == "optional_face"
                and payload.consent_type == "class_code_only"
                else "selected"
            ),
        )
    )
    await db.commit()
    setup_state = await get_student_setup_state(db, current_user)
    return {
        "detail": "Attendance preference saved.",
        **setup_state,
        "face_template_enrollment_available": False,
    }


@router.post("/device-recovery-requests", status_code=status.HTTP_202_ACCEPTED)
async def request_device_replacement(
    payload: DeviceRecoveryRequestCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_student(request, current_user)
    linked_credential = await db.scalar(
        select(WebAuthnCredential.id)
        .where(WebAuthnCredential.user_id == current_user.id)
        .limit(1)
    )
    if linked_credential is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="There is no linked phone to replace. Contact your school for help.",
        )

    pending = await db.scalar(
        select(DeviceRecoveryRequest.id).where(
            DeviceRecoveryRequest.user_id == current_user.id,
            DeviceRecoveryRequest.status == "pending",
        )
    )
    if pending is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A phone replacement request is already waiting for your school.",
        )

    recovery_request = DeviceRecoveryRequest(
        user_id=current_user.id,
        reason=payload.reason,
        status="pending",
    )
    db.add(recovery_request)
    await db.commit()
    await db.refresh(recovery_request)
    return {
        "id": recovery_request.id,
        "status": recovery_request.status,
        "detail": "Your school will verify the request. Your current phone link is unchanged.",
    }
