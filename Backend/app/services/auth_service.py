
from sqlalchemy.orm import Session

from app.models.admin import Admin
from app.models.admin_session import AdminSession

from app.core.security import (
    verify_password,
    create_access_token
)


def authenticate_admin(
    db: Session,
    username: str,
    password: str
):

    admin = db.query(Admin).filter(
        (Admin.username == username) | (Admin.email == username.lower())
    ).first()

    if not admin:
        return None

    if not admin.is_active:
        return None

    if not verify_password(
        password,
        admin.hashed_password
    ):
        return None

    token, token_jti = create_access_token({
        "sub": str(admin.id),
        "username": admin.username
    })

    # Create active database session
    admin_session = AdminSession(
        admin_id=admin.id,
        token_jti=token_jti
    )

    db.add(admin_session)
    db.commit()

    return {
        "access_token": token,
        "token_type": "bearer",
        "id": admin.id,
        "username": admin.username,
        "email": admin.email,
        "role": getattr(admin, "role", "admin"),
        "is_active": admin.is_active
    }
