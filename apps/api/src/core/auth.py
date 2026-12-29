import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from fastapi import Depends, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool
from jose import JWTError, jwt
from passlib.context import CryptContext
from passlib.exc import UnknownHashError
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import settings
from core.database import get_async_db
from models.user import User
from services.admin_audit import record_admin_audit_event as _record_admin_audit_event

pwd_context = CryptContext(
    schemes=["pbkdf2_sha256"],
    deprecated="auto",
    pbkdf2_sha256__rounds=600_000,
)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return pwd_context.verify(plain, hashed)
    except UnknownHashError:
        return False


async def hash_password_async(password: str) -> str:
    return await run_in_threadpool(hash_password, password)


async def verify_password_async(plain: str, hashed: str) -> bool:
    return await run_in_threadpool(verify_password, plain, hashed)


def create_access_token(
    data: dict[str, Any], expires_delta: timedelta | None = None
) -> str:
    to_encode = data.copy()
    expire = datetime.now(UTC) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


async def get_current_user(
    request: Request,
    db: AsyncSession = Depends(get_async_db),
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    authorization = request.headers.get("authorization", "")
    token = (
        authorization[7:]
        if authorization.lower().startswith("bearer ")
        else request.cookies.get("attendflow_access_token")
    )
    if not token:
        raise credentials_exception

    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        user_id = payload.get("sub")
        if not isinstance(user_id, str):
            raise credentials_exception
        user_uuid = uuid.UUID(user_id)
        token_version = payload.get("token_version")
    except (JWTError, ValueError):
        raise credentials_exception

    user = await db.get(User, user_uuid)
    if (
        not user
        or not user.is_active
        or token_version != user.token_version
    ):
        raise credentials_exception

    active_role = payload.get("active_role")
    if active_role is not None and active_role not in user.roles:
        raise credentials_exception
    request.state.active_role = active_role
    if request.method in {"POST", "PUT", "PATCH", "DELETE"} and request.url.path.startswith(
        ("/api/admin/", "/api/academic/")
    ):
        route = request.scope.get("route")
        route_path = getattr(route, "path", request.url.path)
        route_name = getattr(route, "name", None) or request.method.lower()
        target_id = next(
            (
                str(value)
                for name, value in request.path_params.items()
                if name.endswith("_id") or name == "id"
            ),
            None,
        )
        db.info["admin_audit_context"] = {
            "actor_id": user.id,
            "actor_name": " ".join(
                part
                for part in (user.first_name, user.middle_name, user.last_name)
                if part
            )
            or user.email,
            "actor_email": user.email,
            "actor_role": active_role or "",
            "method": request.method,
            "action": route_name,
            "resource": route_path,
            "target_id": target_id,
        }
    return user
