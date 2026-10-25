
import json
from datetime import time
from decimal import Decimal, InvalidOperation
from io import BytesIO

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Form,
    File,
    UploadFile,
    Response,
)
from sqlalchemy.orm import Session
from pydantic import ValidationError, BaseModel, EmailStr
from PIL import Image

from database import SessionLocal
import models

from schemas.owner import OwnerRegistration
from core.security import hash_password, verify_password
from core.tokens import create_access_token


router = APIRouter(prefix="/api/owner", tags=["Owner"])


# Database connection
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# --------------------------------------------------
# OWNER REGISTRATION
# --------------------------------------------------

@router.post("/register")
async def register_owner(
    fullName: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    password: str = Form(...),
    propertyType: str = Form(...),
    propertyName: str = Form(...),
    description: str = Form(...),
    totalRooms: int = Form(...),
    address: str = Form(...),
    town: str = Form(...),
    state: str = Form(...),
    district: str = Form(...),
    pincode: str = Form(...),
    landmark: str = Form(""),
    amenities: str = Form(...),
    mealPlan: str = Form(...),
    checkIn: str = Form(...),
    checkOut: str = Form(...),
    pets: str = Form(...),
    cancellation: str = Form(...),
    pricePerNight: str = Form(...),
    agree: str = Form(...),
    photos: list[UploadFile] = File(...),
    db: Session = Depends(get_db)
):

    # 1. Validate registration form
    try:
        amenities_list = json.loads(amenities)

        data = OwnerRegistration(
            fullName=fullName,
            email=email,
            phone=phone,
            password=password,
            propertyType=propertyType,
            propertyName=propertyName,
            description=description,
            totalRooms=totalRooms,
            address=address,
            town=town,
            state=state,
            district=district,
            pincode=pincode,
            landmark=landmark or None,
            amenities=amenities_list,
            mealPlan=mealPlan,
            checkIn=checkIn,
            checkOut=checkOut,
            pets=pets.lower() == "true",
            cancellation=cancellation,
            pricePerNight=Decimal(pricePerNight),
            agree=agree.lower() == "true"
        )

    except (ValueError, TypeError, ValidationError, InvalidOperation) as e:
        raise HTTPException(status_code=422, detail=str(e))

    if pets.lower() not in ("true", "false"):
        raise HTTPException(422, "Invalid pets value")

    if not 3 <= len(photos) <= 8:
        raise HTTPException(422, "Upload between 3 and 8 photos")

    if agree.lower() != "true":
        raise HTTPException(422, "You must accept the terms")

    # 2. Validate uploaded photos
    for photo in photos:
        contents = await photo.read()

        if len(contents) > 5 * 1024 * 1024:
            raise HTTPException(422, "Photo must be under 5 MB")

        try:
            image = Image.open(BytesIO(contents))
            image.verify()

            if image.format not in ("JPEG", "PNG", "WEBP"):
                raise HTTPException(
                    422,
                    "Only JPEG, PNG and WebP allowed"
                )

        except (OSError, ValueError):
            raise HTTPException(422, "Invalid image file")

        await photo.seek(0)

    # 3. Save everything in one database transaction
    try:

        existing_user = db.query(models.User).filter(
            models.User.email == str(data.email)
        ).first()

        if existing_user:

            # Admin accounts cannot become owners.
            if existing_user.role == "admin":
                raise HTTPException(
                    status_code=403,
                    detail="Admin accounts cannot register as owners"
                )

            # Verify the existing account password.
            if not existing_user.password_hash:
                raise HTTPException(
                    status_code=403,
                    detail="Please set up your account password before owner registration"
                )

            if not verify_password(
                data.password,
                existing_user.password_hash
            ):
                raise HTTPException(
                    status_code=401,
                    detail="Incorrect existing account password"
                )

            # Prevent duplicate property applications.
            existing_property = db.query(models.Property).filter(
                models.Property.owner_id == existing_user.id
            ).first()

            if existing_property:
                raise HTTPException(
                    status_code=409,
                    detail="You already have a property application"
                )

            owner_user = existing_user
            owner_user.is_owner = True
            owner_user.phone = data.phone

        else:

            # New account gets customer and owner permissions.
            owner_user = models.User(
                name=data.fullName,
                email=str(data.email),
                phone=data.phone,
                password_hash=hash_password(data.password),
                role="customer",
                is_owner=True,
                is_active=True
            )

            db.add(owner_user)
            db.flush()

        # 4. Create property
        property_record = models.Property(
            owner_id=owner_user.id,
            name=data.propertyName,
            property_type=data.propertyType,
            description=data.description,
            address=data.address,
            city=data.town,
            state=data.state,
            district=data.district,
            pincode=data.pincode,
            landmark=data.landmark,
            total_rooms=data.totalRooms,
            meal_plan=data.mealPlan,
            check_in_time=time.fromisoformat(data.checkIn),
            check_out_time=time.fromisoformat(data.checkOut),
            pets_allowed=data.pets,
            cancellation_policy=data.cancellation,
            price_per_night=data.pricePerNight,
            status="pending"
        )

        db.add(property_record)
        db.flush()

        # 5. Create owner application
        owner_application = models.OwnerApplication(
            user_id=owner_user.id,
            property_id=property_record.id,
            status="pending"
        )

        db.add(owner_application)

        # 6. Save property photos
        content_types = {
            "JPEG": "image/jpeg",
            "PNG": "image/png",
            "WEBP": "image/webp"
        }

        for index, photo in enumerate(photos):
            contents = await photo.read()
            image = Image.open(BytesIO(contents))

            db.add(models.PropertyImage(
                property_id=property_record.id,
                image_data=contents,
                content_type=content_types[image.format],
                is_cover=(index == 0),
                display_order=index
            ))

        # 7. Save property amenities
        for amenity_name in data.amenities:

            amenity_name = amenity_name.strip()

            if not amenity_name:
                continue

            amenity = db.query(models.Amenity).filter(
                models.Amenity.name == amenity_name
            ).first()

            if not amenity:
                amenity = models.Amenity(name=amenity_name)
                db.add(amenity)
                db.flush()

            db.add(models.PropertyAmenity(
                property_id=property_record.id,
                amenity_id=amenity.id
            ))

        # 8. Commit transaction
        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()
        print("Registration error:", e)
        raise HTTPException(
            status_code=500,
            detail="Registration failed"
        )

    return {
        "message": "Owner application submitted successfully"
    }


# --------------------------------------------------
# OWNER LOGIN
# --------------------------------------------------

class OwnerLogin(BaseModel):
    email: EmailStr
    password: str


@router.post("/auth/login")
def owner_login(
    data: OwnerLogin,
    response: Response,
    db: Session = Depends(get_db),
):

    user = db.query(models.User).filter(
        models.User.email == str(data.email)
    ).first()

    # Check credentials
    if not user or not user.password_hash or not verify_password(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Check account status
    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    # Check owner permission
    if not user.is_owner:
        raise HTTPException(
            status_code=403,
            detail="This account does not have owner access"
        )

    # Check approved property
    property_record = db.query(models.Property).filter(
        models.Property.owner_id == user.id,
        models.Property.status == "approved"
    ).first()

    if not property_record:
        raise HTTPException(
            status_code=403,
            detail="Your property application is not approved"
        )

    # Generate access token
    token = create_access_token(str(user.id))

    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,  # Set True in production with HTTPS
        samesite="lax",
        max_age=900,
        path="/",
    )

    return {
        "message": "Owner login successful"
    }
