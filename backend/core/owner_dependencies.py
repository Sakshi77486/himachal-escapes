
from fastapi import Depends, HTTPException, Cookie
from jose import JWTError
from sqlalchemy.orm import Session

import models
from core.dependencies import get_db
from core.tokens import decode_access_token


def require_owner(
    access_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
):
    # 1. Check authentication cookie
    if not access_token:
        raise HTTPException(
            status_code=401,
            detail="Not authenticated"
        )

    # 2. Decode and validate JWT
    try:
        payload = decode_access_token(access_token)
        user_id = payload.get("sub")

        if not user_id or not user_id.isdigit():
            raise HTTPException(
                status_code=401,
                detail="Invalid session"
            )

    except JWTError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session"
        )

    # 3. Find active user
    owner = db.query(models.User).filter(
        models.User.id == int(user_id),
        models.User.is_active.is_(True),
    ).first()

    if not owner:
        raise HTTPException(
            status_code=403,
            detail="Owner access required"
        )

    # 4. Verify owner permission
    if not owner.is_owner:
        raise HTTPException(
            status_code=403,
            detail="This account does not have owner permission"
        )

    # 5. Verify at least one approved property
    approved_property = db.query(models.Property).filter(
        models.Property.owner_id == owner.id,
        models.Property.status == "approved",
    ).first()

    if not approved_property:
        raise HTTPException(
            status_code=403,
            detail="Approved property required"
        )

    return owner
