
from fastapi import FastAPI, Depends, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from api.admin_owners import router as admin_owners_router
from database import SessionLocal
import models
from redis_client import redis_client

from api.admin import router as admin_router
from api.admin_auth import router as admin_auth_router
from api.owner import router as owner_router
from api.owner_dashboard import router as owner_dashboard_router
from api.owner_property import router as owner_property_router
from api.admin_dashboard import router as admin_dashboard_router
from api.admin_customers import router as admin_customers_router

from pydantic import BaseModel, EmailStr
from otp_service import generate_otp, store_otp, verify_otp
from email_service import send_otp_email


app = FastAPI(title="Himachal Booking API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(admin_auth_router)
app.include_router(owner_router)
app.include_router(admin_router)
app.include_router(owner_dashboard_router)
app.include_router(owner_property_router)
app.include_router(admin_dashboard_router)
app.include_router(admin_customers_router)
app.include_router(admin_owners_router)

# Database connection
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# OTP schemas
class OTPRequest(BaseModel):
    email: EmailStr


class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp: str
    name: str = "Customer"


# Send OTP
@app.post("/api/otp/send")
def send_otp(data: OTPRequest):
    otp = generate_otp()
    store_otp(data.email, otp)
    send_otp_email(data.email, otp)
    return {"message": "OTP sent successfully"}


# Verify OTP
@app.post("/api/otp/verify")
def verify_email_otp(
    data: OTPVerifyRequest,
    db: Session = Depends(get_db)
):
    if not verify_otp(data.email, data.otp):
        return {
            "verified": False,
            "message": "Invalid or expired OTP"
        }

    user = db.query(models.User).filter(
        models.User.email == str(data.email)
    ).first()

    if not user:
        user = models.User(
            name=data.name,
            email=str(data.email),
            role="customer"
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return {
        "verified": True,
        "message": "OTP verified",
        "user_id": user.id,
        "name": user.name
    }


# Home
@app.get("/")
def home():
    return {"message": "Himachal Booking API is working"}


# Health check
@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(__import__("sqlalchemy").text("SELECT 1"))
    return {
        "status": "ok",
        "database": "connected"
    }


# Get all approved properties with real database data
@app.get("/api/properties")
def get_properties(db: Session = Depends(get_db)):

    properties = db.query(models.Property).filter(
        models.Property.status == "approved"
    ).all()

    results = []

    for prop in properties:

        owner = db.query(models.User).filter(
            models.User.id == prop.owner_id
        ).first()

        photos = db.query(models.PropertyImage).filter(
            models.PropertyImage.property_id == prop.id
        ).order_by(
            models.PropertyImage.display_order.asc()
        ).all()

        photo_data = [
            {
                "id": photo.id,
                "caption": photo.caption,
                "is_cover": photo.is_cover,
                "url": f"/api/properties/{prop.id}/images/{photo.id}"
            }
            for photo in photos
        ]

        cover_photo = next(
            (photo for photo in photo_data if photo["is_cover"]),
            photo_data[0] if photo_data else None
        )

        amenities = db.query(models.Amenity.name).join(
            models.PropertyAmenity,
            models.PropertyAmenity.amenity_id == models.Amenity.id
        ).filter(
            models.PropertyAmenity.property_id == prop.id
        ).all()

        rooms = db.query(models.Room).filter(
            models.Room.property_id == prop.id,
            models.Room.is_active.is_(True)
        ).all()

        rating_data = db.query(
            func.avg(models.Review.rating),
            func.count(models.Review.id)
        ).filter(
            models.Review.property_id == prop.id
        ).first()

        results.append({
            "id": prop.id,
            "owner_id": prop.owner_id,
            "owner_name": owner.name if owner else None,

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
            "check_in_time": str(prop.check_in_time) if prop.check_in_time else None,
            "check_out_time": str(prop.check_out_time) if prop.check_out_time else None,

            "pets_allowed": prop.pets_allowed,
            "cancellation_policy": prop.cancellation_policy,
            "price_per_night": float(prop.price_per_night) if prop.price_per_night is not None else None,
            "max_guests": prop.max_guests,

            "latitude": float(prop.latitude) if prop.latitude is not None else None,
            "longitude": float(prop.longitude) if prop.longitude is not None else None,

            "status": prop.status,
            "created_at": prop.created_at,

            "photos": photo_data,
            "cover_image": cover_photo["url"] if cover_photo else None,

            "amenities": [item[0] for item in amenities],

            "rooms": [
                {
                    "id": room.id,
                    "name": room.name,
                    "description": room.description,
                    "capacity": room.capacity,
                    "quantity": room.quantity,
                    "nightly_price": float(room.nightly_price)
                }
                for room in rooms
            ],

            "average_rating": (
                round(float(rating_data[0]), 1)
                if rating_data[0] is not None else None
            ),
            "review_count": rating_data[1] or 0
        })

    return results


# Serve property photos
@app.get("/api/properties/{property_id}/images/{image_id}")
def get_property_image(
    property_id: int,
    image_id: int,
    db: Session = Depends(get_db)
):
    prop = db.query(models.Property).filter(
        models.Property.id == property_id,
        models.Property.status == "approved"
    ).first()

    if not prop:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    photo = db.query(models.PropertyImage).filter(
        models.PropertyImage.id == image_id,
        models.PropertyImage.property_id == property_id
    ).first()

    if not photo:
        raise HTTPException(
            status_code=404,
            detail="Image not found"
        )

    return Response(
        content=photo.image_data,
        media_type=photo.content_type
    )


# Redis health
@app.get("/api/redis-health")
def redis_health():
    try:
        redis_client.set("himachal_test", "connected", ex=30)
        result = redis_client.get("himachal_test")

        return {
            "redis": "connected" if result == "connected" else "error"
        }

    except Exception:
        return {"redis": "connection_failed"}
