
from fastapi import APIRouter, Depends, HTTPException, Cookie, Response
from jose import JWTError
from pydantic import BaseModel
from sqlalchemy.orm import Session

import models
from core.dependencies import get_db
from core.tokens import decode_access_token
from email_service import send_approval_email


router = APIRouter(prefix="/api/admin", tags=["Admin"])


def require_admin(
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

    admin = db.query(models.User).filter(
        models.User.id == int(user_id),
        models.User.role == "admin",
        models.User.is_active.is_(True),
    ).first()

    if not admin:
        raise HTTPException(status_code=403, detail="Admin access required")

    return admin


class ApplicationStatus(BaseModel):
    status: str


@router.get("/applications")
def get_applications(
    status_filter: str = "pending",
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    query = (
        db.query(models.OwnerApplication, models.User, models.Property)
        .join(models.User, models.OwnerApplication.user_id == models.User.id)
        .join(models.Property, models.OwnerApplication.property_id == models.Property.id)
    )

    if status_filter.lower() != "all":
        query = query.filter(
            models.OwnerApplication.status == status_filter.lower()
        )

    results = query.order_by(
        models.OwnerApplication.created_at.desc()
    ).all()

    return [
        {
            "id": application.id,
            "application_id": application.id,
            "user_id": user.id,
            "owner": user.name,
            "email": user.email,
            "phone": user.phone,
            "property": property.name,
            "location": property.city,
            "address": property.address,
            "type": property.property_type,
            "status": application.status,
            "submitted": (
                application.created_at.isoformat()
                if application.created_at else None
            ),
            "photos": db.query(models.PropertyImage).filter(
                models.PropertyImage.property_id == property.id
            ).count(),
        }
        for application, user, property in results
    ]


@router.get("/applications/{application_id}")
def get_application_details(
    application_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    result = (
        db.query(models.OwnerApplication, models.User, models.Property)
        .join(models.User, models.OwnerApplication.user_id == models.User.id)
        .join(models.Property, models.OwnerApplication.property_id == models.Property.id)
        .filter(models.OwnerApplication.id == application_id)
        .first()
    )

    if not result:
        raise HTTPException(status_code=404, detail="Application not found")

    application, user, property = result

    amenities = (
        db.query(models.Amenity.name)
        .join(
            models.PropertyAmenity,
            models.PropertyAmenity.amenity_id == models.Amenity.id,
        )
        .filter(models.PropertyAmenity.property_id == property.id)
        .all()
    )

    rooms = db.query(models.Room).filter(
        models.Room.property_id == property.id
    ).all()

    photos = db.query(models.PropertyImage).filter(
        models.PropertyImage.property_id == property.id
    ).all()

    return {
        "id": application.id,
        "application_id": application.id,
        "status": application.status,
        "submitted": (
            application.created_at.isoformat()
            if application.created_at else None
        ),
        "owner": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "phone": user.phone,
        },
        "property": {
            "id": property.id,
            "name": property.name,
            "type": property.property_type,
            "description": property.description,
            "address": property.address,
            "city": property.city,
            "state": property.state,
            "district": property.district,
            "pincode": property.pincode,
            "landmark": property.landmark,
            "max_guests": property.max_guests,
            "total_rooms": property.total_rooms,
            "meal_plan": property.meal_plan,
            "price_per_night": (
                str(property.price_per_night)
                if property.price_per_night is not None else None
            ),
            "check_in_time": (
                property.check_in_time.isoformat()
                if property.check_in_time else None
            ),
            "check_out_time": (
                property.check_out_time.isoformat()
                if property.check_out_time else None
            ),
            "pets_allowed": property.pets_allowed,
            "cancellation_policy": property.cancellation_policy,
        },
        "amenities": [item[0] for item in amenities],
        "rooms": [
            {
                "id": room.id,
                "name": room.name,
                "description": room.description,
                "capacity": room.capacity,
                "quantity": room.quantity,
                "nightly_price": str(room.nightly_price),
            }
            for room in rooms
        ],
        "photos": [
            {
                "id": photo.id,
                "url": f"/api/admin/applications/{application.id}/photos/{photo.id}",
                "caption": photo.caption,
                "content_type": photo.content_type,
                "is_cover": photo.is_cover,
            }
            for photo in photos
        ],
    }


@router.get("/applications/{application_id}/photos/{photo_id}")
def get_application_photo(
    application_id: int,
    photo_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    application = db.query(models.OwnerApplication).filter(
        models.OwnerApplication.id == application_id
    ).first()

    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    photo = db.query(models.PropertyImage).filter(
        models.PropertyImage.id == photo_id,
        models.PropertyImage.property_id == application.property_id,
    ).first()

    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    return Response(
        content=photo.image_data,
        media_type=photo.content_type,
    )


@router.patch("/applications/{application_id}/status")
def update_application_status(
    application_id: int,
    data: ApplicationStatus,
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    new_status = data.status.strip().lower()

    if new_status not in ["approved", "rejected"]:
        raise HTTPException(
            status_code=400,
            detail="Status must be approved or rejected",
        )

    application = db.query(models.OwnerApplication).filter(
        models.OwnerApplication.id == application_id
    ).first()

    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    if application.status != "pending":
        raise HTTPException(
            status_code=409,
            detail="Application has already been reviewed",
        )

    property = db.query(models.Property).filter(
        models.Property.id == application.property_id
    ).first()

    if not property:
        raise HTTPException(status_code=404, detail="Property not found")

    user = db.query(models.User).filter(
        models.User.id == application.user_id
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="Owner not found")

    try:
        application.status = new_status
        property.status = new_status
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update application",
        )

    # Send email only after successful approval.
    if new_status == "approved":
        try:
            send_approval_email(
                user.email,
                user.name,
                property.name,
            )
        except Exception as e:
            print("Approval email failed:", e)

    return {
        "message": f"Application {new_status} successfully",
        "application_id": application.id,
        "user_id": application.user_id,
        "status": application.status,
    }
