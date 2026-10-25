
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, Date, DateTime,
    ForeignKey, Numeric, Time, LargeBinary, CheckConstraint, UniqueConstraint,
    func
)
from database import Base


# 1. All platform users
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=True)
    phone = Column(String(30))
    role = Column(String(20), nullable=False, default="customer")
    is_owner = Column(Boolean, nullable=False, default=False, server_default="false")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# 2. Villas, resorts and other stays
class Property(Base):
    __tablename__ = "properties"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(180), nullable=False)
    property_type = Column(String(40), nullable=False, default="resort")
    description = Column(Text)
    address = Column(Text)
    city = Column(String(100), nullable=False)
    state = Column(String(100), default="Himachal Pradesh")
    district = Column(String(100))
    pincode = Column(String(10))
    landmark = Column(String(200))
    total_rooms = Column(Integer)
    meal_plan = Column(String(100))
    check_in_time = Column(Time)
    check_out_time = Column(Time)
    pets_allowed = Column(Boolean)
    cancellation_policy = Column(Text)
    price_per_night = Column(Numeric(10, 2))
    latitude = Column(Numeric(10, 7))
    longitude = Column(Numeric(10, 7))
    max_guests = Column(Integer, nullable=False, default=2)
    status = Column(String(20), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# 3. Property photos
class PropertyImage(Base):
    __tablename__ = "property_images"

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    image_data = Column(LargeBinary, nullable=False)
    content_type = Column(String(100), nullable=False)
    caption = Column(String(200))
    is_cover = Column(Boolean, default=False)
    display_order = Column(Integer, default=0)


# 4. Amenities: Wi-Fi, parking, pool, etc.
class OwnerApplication(Base):
    __tablename__ = "owner_applications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    status = Column(String(20), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Amenity(Base):
    __tablename__ = "amenities"

    id = Column(Integer, primary_key=True)
    name = Column(String(100), unique=True, nullable=False)


class PropertyAmenity(Base):
    __tablename__ = "property_amenities"

    property_id = Column(
        Integer, ForeignKey("properties.id"), primary_key=True
    )
    amenity_id = Column(
        Integer, ForeignKey("amenities.id"), primary_key=True
    )


# 5. Rooms within a property
class Room(Base):
    __tablename__ = "rooms"
    __table_args__ = (
        CheckConstraint("capacity > 0", name="ck_room_capacity"),
        CheckConstraint("nightly_price >= 0", name="ck_room_price"),
    )

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    name = Column(String(120), nullable=False)
    description = Column(Text)
    capacity = Column(Integer, nullable=False, default=2)
    quantity = Column(Integer, nullable=False, default=1)
    nightly_price = Column(Numeric(10, 2), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)


# 6. Seasonal/date-specific room rates
class RoomRate(Base):
    __tablename__ = "room_rates"
    __table_args__ = (
        CheckConstraint("end_date > start_date", name="ck_rate_dates"),
        CheckConstraint("nightly_price >= 0", name="ck_rate_price"),
    )

    id = Column(Integer, primary_key=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    nightly_price = Column(Numeric(10, 2), nullable=False)


# 7. Optional meals, sightseeing and other extras
class Experience(Base):
    __tablename__ = "experiences"

    id = Column(Integer, primary_key=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    name = Column(String(150), nullable=False)
    description = Column(Text)
    price_per_person = Column(Numeric(10, 2), nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)


# 8. Resort bookings
class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("check_out > check_in", name="ck_booking_dates"),
        CheckConstraint("guests > 0", name="ck_booking_guests"),
        CheckConstraint("total_amount >= 0", name="ck_booking_total"),
    )

    id = Column(Integer, primary_key=True, index=True)
    booking_code = Column(String(40), unique=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    check_in = Column(Date, nullable=False)
    check_out = Column(Date, nullable=False)
    guests = Column(Integer, nullable=False)
    meal_plan = Column(String(30), default="room_only")
    total_amount = Column(Numeric(12, 2), nullable=False)
    status = Column(String(30), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class BookingExperience(Base):
    __tablename__ = "booking_experiences"

    id = Column(Integer, primary_key=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=False)
    experience_id = Column(
        Integer, ForeignKey("experiences.id"), nullable=False
    )
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Numeric(10, 2), nullable=False)


# 9. Café listings
class Cafe(Base):
    __tablename__ = "cafes"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(180), nullable=False)
    description = Column(Text)
    address = Column(Text)
    city = Column(String(100), nullable=False)
    opening_time = Column(Time)
    closing_time = Column(Time)
    status = Column(String(20), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class CafeImage(Base):
    __tablename__ = "cafe_images"

    id = Column(Integer, primary_key=True)
    cafe_id = Column(Integer, ForeignKey("cafes.id"), nullable=False)
    image_url = Column(Text, nullable=False)
    is_cover = Column(Boolean, default=False)


# 10. Café menus
class MenuCategory(Base):
    __tablename__ = "menu_categories"

    id = Column(Integer, primary_key=True)
    cafe_id = Column(Integer, ForeignKey("cafes.id"), nullable=False)
    name = Column(String(100), nullable=False)


class MenuItem(Base):
    __tablename__ = "menu_items"

    id = Column(Integer, primary_key=True)
    category_id = Column(
        Integer, ForeignKey("menu_categories.id"), nullable=False
    )
    name = Column(String(150), nullable=False)
    description = Column(Text)
    price = Column(Numeric(10, 2), nullable=False)
    is_available = Column(Boolean, nullable=False, default=True)


# 11. Café tables
class CafeTable(Base):
    __tablename__ = "cafe_tables"

    id = Column(Integer, primary_key=True)
    cafe_id = Column(Integer, ForeignKey("cafes.id"), nullable=False)
    table_name = Column(String(50), nullable=False)
    capacity = Column(Integer, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)


# 12. Café reservations
class CafeReservation(Base):
    __tablename__ = "cafe_reservations"
    __table_args__ = (
        CheckConstraint("party_size > 0", name="ck_party_size"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    cafe_id = Column(Integer, ForeignKey("cafes.id"), nullable=False)
    table_id = Column(Integer, ForeignKey("cafe_tables.id"))
    reservation_date = Column(Date, nullable=False)
    reservation_time = Column(Time, nullable=False)
    party_size = Column(Integer, nullable=False)
    status = Column(String(30), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# 13. Payment transaction records
class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=True)
    cafe_reservation_id = Column(
        Integer, ForeignKey("cafe_reservations.id"), nullable=True
    )
    provider = Column(String(50))
    provider_reference = Column(String(200), unique=True)
    amount = Column(Numeric(12, 2), nullable=False)
    status = Column(String(30), nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# 14. Guest reviews
class Review(Base):
    __tablename__ = "reviews"
    __table_args__ = (
        CheckConstraint("rating >= 1 AND rating <= 5", name="ck_review_rating"),
    )

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=True)
    cafe_id = Column(Integer, ForeignKey("cafes.id"), nullable=True)
    rating = Column(Integer, nullable=False)
    comment = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
