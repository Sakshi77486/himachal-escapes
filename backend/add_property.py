
from database import SessionLocal
import models

db = SessionLocal()

try:
    owner = db.query(models.User).filter(
        models.User.email == "owner@test.com"
    ).first()

    if not owner:
        owner = models.User(
            name="Test Owner",
            email="owner@test.com",
            password_hash="temporary-test-hash",
            role="owner",
            is_active=True,
        )
        db.add(owner)
        db.commit()
        db.refresh(owner)

    property_item = models.Property(
        owner_id=owner.id,
        name="Mountain View Stay",
        property_type="resort",
        description="A beautiful mountain stay in Himachal Pradesh.",
        address="Near Mall Road",
        city="Manali",
        state="Himachal Pradesh",
        max_guests=4,
        status="approved",
    )

    db.add(property_item)
    db.commit()
    print("Owner and resort added successfully!")

except Exception as error:
    db.rollback()
    print("Error:", error)

finally:
    db.close()
