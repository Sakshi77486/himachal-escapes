from pydantic import BaseModel, EmailStr, Field, ConfigDict,field_validator ,StrictBool
from typing import Optional
from datetime import time
from decimal import Decimal

class OwnerRegistration(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    fullName: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(min_length=10, max_length=15)
    password: str = Field(min_length=12, max_length=128)

    propertyType: str = Field(min_length=2, max_length=40)
    propertyName: str = Field(min_length=2, max_length=180)
    description: str = Field(min_length=20, max_length=3000)
    totalRooms: int = Field(gt=0, le=500)
    address: str = Field(min_length=5, max_length=500)
    town: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    district: str = Field(min_length=2, max_length=100)
    pincode: str = Field(pattern=r"^\d{6}$")
    landmark: Optional[str] = Field(default=None, max_length=200)
    amenities: list[str] = Field(min_length=1, max_length=30)
    mealPlan: str = Field(min_length=2, max_length=100)
    checkIn: str
    checkOut: str
    pets: StrictBool
    cancellation: str = Field(min_length=5, max_length=1000)
    
    pricePerNight: Decimal = Field(ge=0, le=1000000)
    agree: StrictBool
    @field_validator("checkIn", "checkOut")
    @classmethod
    def validate_time(cls, value):
        try:
            if len(value) != 5:
                raise ValueError("Use HH:MM format")
            time.fromisoformat(value)
        except ValueError:
            raise ValueError("Time must be in HH:MM format")
        return value
    @field_validator("password")
    @classmethod
    def validate_password(cls, value):
        if not any(c.isupper() for c in value):
            raise ValueError("Password needs an uppercase letter")
        if not any(c.islower() for c in value):
            raise ValueError("Password needs a lowercase letter")
        if not any(c.isdigit() for c in value):
            raise ValueError("Password needs a number")
        if not any(not c.isalnum() for c in value):
            raise ValueError("Password needs a special character")
        return value
    @field_validator("amenities")
    @classmethod
    def validate_amenities(cls, value):
        if len(value) != len(set(a.lower() for a in value)):
            raise ValueError("Duplicate amenities are not allowed")
        return value
    @field_validator("agree")
    @classmethod
    def validate_agreement(cls, value):
        if value is not True:
            raise ValueError("You must accept the Terms and Conditions")
        return value