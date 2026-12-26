from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select

from core.database import get_async_db
from core.auth import (
    get_current_user,
    hash_password_async,
    verify_password_async,
)
from models.user import User
from schemas.user import (
    ChangePasswordRequest,
    LoginRequest,
    LoginResponse,
    UserResponse,
    WorkspaceRequest,
    WorkspaceResponse,
)
from services.auth import (
    clear_session_cookie,
    get_student_setup_state,
    login_next_step,
    set_session_cookie,
    user_response,
)


router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/", response_model=LoginResponse)
async def login(
    payload: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_async_db),
):
    result = await db.execute(
        select(User).where(func.lower(User.email) == payload.email.lower())
    )
    user = result.scalar_one_or_none()

    if user is None or not await verify_password_async(
        payload.password, user.password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")

    setup_state = await get_student_setup_state(db, user)
    active_role = user.roles[0] if len(user.roles) == 1 else None
    set_session_cookie(response, user, active_role)
    return LoginResponse(
        user=user_response(user, active_role=active_role, setup_state=setup_state),
        next_step=login_next_step(user, setup_state, active_role),
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    current_user.token_version += 1
    await db.commit()
    clear_session_cookie(response)


@router.post("/workspace", response_model=WorkspaceResponse)
async def select_workspace(
    payload: WorkspaceRequest,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    if payload.role not in current_user.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This workspace is not assigned to your account.",
        )

    setup_state = await get_student_setup_state(db, current_user)
    set_session_cookie(response, current_user, payload.role)
    return WorkspaceResponse(
        user=user_response(
            current_user,
            active_role=payload.role,
            setup_state=setup_state,
        ),
        next_step=login_next_step(current_user, setup_state, payload.role),
    )


@router.patch("/change-password", status_code=status.HTTP_200_OK)
async def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    if not await verify_password_async(
        payload.current_password, current_user.password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect",
        )
    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password",
        )

    current_user.password = await hash_password_async(payload.new_password)
    current_user.token_version += 1
    await db.commit()
    clear_session_cookie(response)
    return {"detail": "Password updated successfully. Please sign in again."}


@router.get("/me", response_model=UserResponse)
async def get_me(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_async_db),
):
    setup_state = await get_student_setup_state(db, current_user)
    # The token's active role is set by get_current_user.
    active_role = getattr(request.state, "active_role", None)
    return user_response(current_user, active_role=active_role, setup_state=setup_state)
