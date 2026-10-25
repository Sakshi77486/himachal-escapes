
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from decimal import Decimal
from datetime import time

import models
from core.dependencies import get_db
from core.owner_dependencies import require_owner

router = APIRouter(
    prefix="/api/owner/property",
    tags=["Owner Property"]
)


class PropertyUpdate(BaseModel):
    name: str | None = None
    property_type: str | None = None
    description: str | None = None
    address: str | None = None
    city: str | None = None
    state: str | None = None
    district: str | None = None
    pincode: str | None = None
    landmark: str | None = None
    total_rooms: int | None = None
    meal_plan: str | None = None
    check_in_time: time | None = None
    check_out_time: time | None = None
    pets_allowed: bool | None = None
    cancellation_policy: str | None = None
    price_per_night: Decimal | None = None
    max_guests: int | None = None
    amenities: list[str] | None = None


def get_owner_property(db, owner_id):
    property_record = db.query(models.Property).filter(
        models.Property.owner_id == owner_id,
        models.Property.status == "approved"
    ).first()

    if not property_record:
        raise HTTPException(404, "Property not found")

    return property_record


@router.get("")
def get_my_property(
    owner=Depends(require_owner),
    db: Session = Depends(get_db)
):
    prop = get_owner_property(db, owner.id)

    amenities = db.query(models.Amenity.name).join(
        models.PropertyAmenity,
        models.PropertyAmenity.amenity_id == models.Amenity.id
    ).filter(
        models.PropertyAmenity.property_id == prop.id
    ).all()

    return {
        "id": prop.id,
        "name": prop.name,
        "property_type": prop.property_type,
        "description": prop.description,
        "address": prop.address,
        "city": prop.city,
        "state": prop.state,
        "district": prop.district,
        "pincode": prop.pincode,
        "landmark": prop.landmark,
        "total_rooms": prop.total_rooms,
        "meal_plan": prop.meal_plan,
        "check_in_time": prop.check_in_time,
        "check_out_time": prop.check_out_time,
        "pets_allowed": prop.pets_allowed,
        "cancellation_policy": prop.cancellation_policy,
        "price_per_night": prop.price_per_night,
        "max_guests": prop.max_guests,
        "status": prop.status,
        "amenities": [item[0] for item in amenities]
    }


@router.put("")
def update_my_property(
    data: PropertyUpdate,
    owner=Depends(require_owner),
    db: Session = Depends(get_db)
):
    prop = get_owner_property(db, owner.id)

    updates = data.model_dump(exclude_unset=True)
    amenities = updates.pop("amenities", None)

    for field, value in updates.items():
        if value is not None:
            setattr(prop, field, value)

    if amenities is not None:
        db.query(models.PropertyAmenity).filter(
            models.PropertyAmenity.property_id == prop.id
        ).delete()

        for name in set(a.strip() for a in amenities if a.strip()):
            amenity = db.query(models.Amenity).filter(
                models.Amenity.name == name
            ).first()

            if not amenity:
                amenity = models.Amenity(name=name)
                db.add(amenity)
                db.flush()

            db.add(models.PropertyAmenity(
                property_id=prop.id,
                amenity_id=amenity.id
            ))

    db.commit()
    db.refresh(prop)

    return {"message": "Property details updated successfully"}

