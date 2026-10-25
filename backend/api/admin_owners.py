
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

import models
from core.dependencies import get_db
from api.admin import require_admin


router = APIRouter(
    prefix="/api/admin/owners",
    tags=["Admin Owners"]
)


class OwnerStatusUpdate(BaseModel):
    is_active: bool


# GET: List all owners
@router.get("")
def get_owners(
    search: str = "",
    status: str = "all",
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(models.User).filter(
        models.User.is_owner.is_(True)
    )

    if search:
        query = query.filter(
            (models.User.name.ilike(f"%{search}%")) |
            (models.User.email.ilike(f"%{search}%")) |
            (models.User.phone.ilike(f"%{search}%"))
        )

    if status == "active":
        query = query.filter(models.User.is_active.is_(True))
    elif status == "inactive":
        query = query.filter(models.User.is_active.is_(False))

    owners = query.order_by(
        models.User.created_at.desc()
    ).offset(skip).limit(limit).all()

    result = []

    for owner in owners:
        properties = db.query(models.Property).filter(
            models.Property.owner_id == owner.id
        ).all()

        result.append({
            "id": owner.id,
            "name": owner.name,
            "email": owner.email,
            "phone": owner.phone,
            "property_name": ", ".join(
                p.name for p in properties
            ),
            "is_active": owner.is_active,
            "created_at": owner.created_at
        })

    return {"owners": result}


# GET: Owner details
@router.get("/{owner_id}")
def get_owner_details(
    owner_id: int,
    admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    owner = db.query(models.User).filter(
        models.User.id == owner_id,
        models.User.is_owner.is_(True)
    ).first()

    if not owner:
        raise HTTPException(
            status_code=404,
            detail="Owner not found"
        )

    properties = db.query(models.Property).filter(
        models.Property.owner_id == owner.id
    ).all()

    return {
        "id": owner.id,
        "name": owner.name,
        "email": owner.email,
        "phone": owner.phone,
        "is_active": owner.is_active,
        "created_at": owner.created_at,
        "properties": [
            {
                "id": p.id,
                "name": p.name,
                "city": p.city,
                "status": p.status
            }
            for p in properties
        ]
    }


# PATCH: Activate or deactivate owner
@router.patch("/{owner_id}/status")
def update_owner_status(
    owner_id: int,
    data: OwnerStatusUpdate,
    admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    owner = db.query(models.User).filter(
        models.User.id == owner_id,
        models.User.is_owner.is_(True)
    ).first()

    if not owner:
        raise HTTPException(
            status_code=404,
            detail="Owner not found"
        )

    owner.is_active = data.is_active
    db.commit()
    db.refresh(owner)

    return {
        "message": "Owner status updated successfully",
        "is_active": owner.is_active
    }
