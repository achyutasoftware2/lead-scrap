
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.admin import Admin
from app.models.admin_session import AdminSession

from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    AdminResponse
)

from app.services.auth_service import authenticate_admin
from app.core.security import decode_access_token


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


bearer_scheme = HTTPBearer()


@router.post("/login", response_model=TokenResponse)
def admin_login(
    credentials: LoginRequest,
    db: Session = Depends(get_db)
):

    result = authenticate_admin(
        db,
        credentials.username,
        credentials.password
    )

    if not result:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    return result


def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):

    token = credentials.credentials

    payload = decode_access_token(token)

    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )

    admin_id = payload.get("sub")
    token_jti = payload.get("jti")

    if not admin_id or not token_jti:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload"
        )

    try:
        admin_id = int(admin_id)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin ID"
        )

    # Verify that this login session is still active
    active_session = db.query(AdminSession).filter(
        AdminSession.admin_id == admin_id,
        AdminSession.token_jti == token_jti,
        AdminSession.revoked_at.is_(None)
    ).first()

    if not active_session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or logged out"
        )

    admin = db.query(Admin).filter(
        Admin.id == admin_id
    ).first()

    if admin is None or not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin not found or inactive"
        )

    return admin


@router.get("/me", response_model=AdminResponse)
def get_admin_profile(
    current_admin: Admin = Depends(get_current_admin)
):
    return current_admin


@router.post("/logout")
def admin_logout(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):

    payload = decode_access_token(credentials.credentials)
    token_jti = payload.get("jti")

    active_session = db.query(AdminSession).filter(
        AdminSession.admin_id == current_admin.id,
        AdminSession.token_jti == token_jti,
        AdminSession.revoked_at.is_(None)
    ).first()

    if active_session:
        active_session.revoked_at = datetime.now(timezone.utc)
        db.commit()

    return {
        "message": "Logged out successfully"
    }
