
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import func, extract

from fastapi import APIRouter, Depends

import models
from core.dependencies import get_db
from api.admin import require_admin


router = APIRouter(
    prefix="/api/admin/dashboard",
    tags=["Admin Dashboard"]
)


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin)
):
    # User statistics
    total_customers = db.query(models.User).filter(
        models.User.role == "customer"
    ).count()

    active_customers = db.query(models.User).filter(
        models.User.role == "customer",
        models.User.is_active.is_(True)
    ).count()

    total_owners = db.query(models.User).filter(
        models.User.role == "owner"
    ).count()

    active_owners = db.query(models.User).filter(
        models.User.role == "owner",
        models.User.is_active.is_(True)
    ).count()

    # Property statistics
    total_properties = db.query(models.Property).count()

    approved_properties = db.query(models.Property).filter(
        models.Property.status == "approved"
    ).count()

    pending_properties = db.query(models.Property).filter(
        models.Property.status == "pending"
    ).count()

    rejected_properties = db.query(models.Property).filter(
        models.Property.status == "rejected"
    ).count()

    # Owner applications
    pending_applications = db.query(
        models.OwnerApplication
    ).filter(
        models.OwnerApplication.status == "pending"
    ).count()

    # Café statistics
    total_cafes = db.query(models.Cafe).count()

    approved_cafes = db.query(models.Cafe).filter(
        models.Cafe.status == "approved"
    ).count()

    pending_cafes = db.query(models.Cafe).filter(
        models.Cafe.status == "pending"
    ).count()

    # Booking statistics
    total_bookings = db.query(models.Booking).count()

    pending_bookings = db.query(models.Booking).filter(
        models.Booking.status == "pending"
    ).count()

    confirmed_bookings = db.query(models.Booking).filter(
        models.Booking.status == "confirmed"
    ).count()

    cancelled_bookings = db.query(models.Booking).filter(
        models.Booking.status == "cancelled"
    ).count()

    completed_bookings = db.query(models.Booking).filter(
        models.Booking.status == "completed"
    ).count()

    # Payment statistics
    total_payments = db.query(models.Payment).count()

    # Monthly booking chart: current year
    current_year = datetime.now(timezone.utc).year

    monthly_bookings = (
        db.query(
            extract("month", models.Booking.created_at).label("month"),
            func.count(models.Booking.id).label("bookings")
        )
        .filter(
            extract("year", models.Booking.created_at) == current_year
        )
        .group_by(
            extract("month", models.Booking.created_at)
        )
        .order_by(
            extract("month", models.Booking.created_at)
        )
        .all()
    )

    booking_chart = [
        {
            "month": int(row.month),
            "bookings": row.bookings
        }
        for row in monthly_bookings
    ]

    return {
        "users": {
            "total_customers": total_customers,
            "active_customers": active_customers,
            "total_owners": total_owners,
            "active_owners": active_owners
        },
        "properties": {
            "total": total_properties,
            "approved": approved_properties,
            "pending": pending_properties,
            "rejected": rejected_properties
        },
        "applications": {
            "pending": pending_applications
        },
        "cafes": {
            "total": total_cafes,
            "approved": approved_cafes,
            "pending": pending_cafes
        },
        "bookings": {
            "total": total_bookings,
            "pending": pending_bookings,
            "confirmed": confirmed_bookings,
            "cancelled": cancelled_bookings,
            "completed": completed_bookings,
            "monthly": booking_chart
        },
        "payments": {
            "total_transactions": total_payments,
            "revenue": None,
            "message": "Revenue unavailable: payment records and verified payment status are not configured."
        },
        "refunds": {
            "status": "not_configured"
        },
        "commissions": {
            "status": "not_configured"
        }
    }
