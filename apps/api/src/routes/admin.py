import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import get_current_user, hash_password_async
from core.database import get_async_db
from models.auth import (
    DeviceRecoveryRequest,
    StudentConsent,
    WebAuthnChallenge,
    WebAuthnCredential,
)
from models.profiles import StudentProfile
from models.user import User
from schemas.user import (
    ADMIN_ROLES,
    AdminRole,
    AdminUserCreate,
    DeviceRecoveryRequestResponse,
    UpdateUserRolesRequest,
    UserResponse,
    has_admin_role,
)
from services.auth import user_response
from services.profiles import sync_role_profiles

router = APIRouter(prefix="/api/admin", tags=["Administration"])


def _require_admin(
    request: Request,
    user: User,
    allowed_roles: tuple[AdminRole, ...] = ADMIN_ROLES,
) -> AdminRole:
    active_role = getattr(request.state, "active_role", None)
    if (
        active_role not in allowed_roles
        or active_role not in user.roles
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission for this administrator action.",
        )
    return active_role


def _enforce_department_scope(
    active_role: AdminRole,
    current_user: User,
    target_department: str | None,
) -> None:
    if active_role != "department_admin":
        return
    admin_department = (
        current_user.admin_profile.department.strip().lower()
        if current_user.admin_profile and current_user.admin_profile.department
        else None
    )
    if not admin_department:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your department administrator account has no assigned department.",
        )
    normalized_target = target_department.strip().lower() if target_department else None
    if normalized_target != admin_department:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Department administrators can only manage records in their own department.",
        )


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_school_user(
    payload: AdminUserCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_admin(request, current_user, ("school_admin",))
    existing = await db.scalar(
        select(User.id).where(User.email == payload.email.lower())
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already belongs to an account.",
        )

    roles = list(dict.fromkeys(payload.roles))
    user = User(
        email=payload.email.lower(),
        password=await hash_password_async(payload.password),
        first_name=payload.first_name,
        middle_name=payload.middle_name,
        last_name=payload.last_name,
        roles=roles,
    )
    sync_role_profiles(
        user,
        roles,
        student_profile=payload.student_profile,
        lecturer_profile=payload.lecturer_profile,
        admin_profile=payload.admin_profile,
    )
    db.add(user)
    try:
        await db.commit()
    except IntegrityError as error:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The email or a profile identifier is already in use.",
        ) from error
    await db.refresh(user)
    return user_response(user)


@router.get(
    "/device-recovery-requests",
    response_model=list[DeviceRecoveryRequestResponse],
)
async def list_device_recovery_requests(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin(request, current_user)
    query = (
        select(DeviceRecoveryRequest, User.email)
        .join(User, User.id == DeviceRecoveryRequest.user_id)
        .where(DeviceRecoveryRequest.status == "pending")
    )
    if active_role == "department_admin":
        admin_department = (
            current_user.admin_profile.department.strip()
            if current_user.admin_profile and current_user.admin_profile.department
            else None
        )
        if not admin_department:
            return []
        query = query.join(StudentProfile, StudentProfile.user_id == User.id).where(
            StudentProfile.department == admin_department
        )
    rows = await db.execute(query.order_by(DeviceRecoveryRequest.created_at))
    return [
        {
            "id": recovery.id,
            "email": email,
            "reason": recovery.reason,
            "status": recovery.status,
            "created_at": recovery.created_at,
        }
        for recovery, email in rows.all()
    ]


@router.post("/device-recovery-requests/{request_id}/approve")
async def approve_device_recovery_request(
    request_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin(request, current_user)
    recovery = await db.scalar(
        select(DeviceRecoveryRequest).where(
            DeviceRecoveryRequest.id == request_id,
            DeviceRecoveryRequest.status == "pending",
        )
    )
    if recovery is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pending device recovery request not found.",
        )
    if recovery.user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot approve your own phone replacement request.",
        )

    student = await db.get(User, recovery.user_id)
    target_department = (
        student.student_profile.department
        if student is not None and student.student_profile is not None
        else None
    )
    _enforce_department_scope(active_role, current_user, target_department)

    await db.execute(
        delete(WebAuthnCredential).where(
            WebAuthnCredential.user_id == recovery.user_id
        )
    )
    await db.execute(
        delete(WebAuthnChallenge).where(WebAuthnChallenge.user_id == recovery.user_id)
    )
    if student is not None:
        student.token_version += 1
    recovery.status = "approved"
    recovery.resolved_by = current_user.id
    recovery.resolved_at = datetime.now(UTC)
    await db.commit()
    return {
        "detail": "The old phone link was removed. The student can link a replacement phone."
    }


@router.post("/device-recovery-requests/{request_id}/reject")
async def reject_device_recovery_request(
    request_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    active_role = _require_admin(request, current_user)
    recovery = await db.scalar(
        select(DeviceRecoveryRequest).where(
            DeviceRecoveryRequest.id == request_id,
            DeviceRecoveryRequest.status == "pending",
        )
    )
    if recovery is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pending device recovery request not found.",
        )

    student = await db.get(User, recovery.user_id)
    target_department = (
        student.student_profile.department
        if student is not None and student.student_profile is not None
        else None
    )
    _enforce_department_scope(active_role, current_user, target_department)

    recovery.status = "rejected"
    recovery.resolved_by = current_user.id
    recovery.resolved_at = datetime.now(UTC)
    await db.commit()
    return {"detail": "The device replacement request was rejected."}


@router.patch("/users/{user_id}/roles", response_model=UserResponse)
async def update_user_roles(
    user_id: uuid.UUID,
    payload: UpdateUserRolesRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    _require_admin(request, current_user, ("school_admin",))
    target = await db.get(User, user_id)
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )
    if target.id == current_user.id and not has_admin_role(payload.roles):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove your own administrator role.",
        )
    if target.id == current_user.id and "school_admin" not in payload.roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove your own school administrator role.",
        )

    target.roles = list(dict.fromkeys(payload.roles))
    sync_role_profiles(
        target,
        target.roles,
        student_profile=payload.student_profile,
        lecturer_profile=payload.lecturer_profile,
        admin_profile=payload.admin_profile,
    )
    target.token_version += 1
    if "student" not in target.roles:
        await db.execute(
            delete(WebAuthnCredential).where(WebAuthnCredential.user_id == target.id)
        )
        await db.execute(
            delete(WebAuthnChallenge).where(WebAuthnChallenge.user_id == target.id)
        )
        await db.execute(
            delete(StudentConsent).where(StudentConsent.user_id == target.id)
        )
    try:
        await db.commit()
    except IntegrityError as error:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A profile identifier is already assigned to another user.",
        ) from error
    await db.refresh(target)
    return user_response(target)
