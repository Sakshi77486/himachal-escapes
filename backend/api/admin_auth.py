
from fastapi import APIRouter, Depends, HTTPException, Response, Cookie, status
from sqlalchemy.orm import Session
from jose import JWTError

from core.dependencies import get_db
from core.tokens import create_access_token, decode_access_token
from schemas.auth import LoginRequest
from services.auth_service import authenticate_user
from models import User

router = APIRouter(prefix="/api/admin/auth", tags=["Admin Authentication"])


@router.post("/login")
def admin_login(
    data: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    user = authenticate_user(
        db, data.email.strip().casefold(), data.password
    )

    if user is None or user.role != "admin":
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(str(user.id))

    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=900,
        path="/",
    )

    return {"message": "Admin login successful"}


@router.get("/me")
def verify_admin_session(
    access_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
):
    if not access_token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        payload = decode_access_token(access_token)
        user_id = payload.get("sub")

        if not user_id or not user_id.isdigit():
            raise HTTPException(status_code=401, detail="Invalid session")

    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired session")

    user = db.query(User).filter(
        User.id == int(user_id),
        User.is_active.is_(True),
        User.role == "admin",
    ).first()

    if not user:
        raise HTTPException(status_code=403, detail="Admin access denied")

    return {"authenticated": True}
