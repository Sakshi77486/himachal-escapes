
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import or_

import models
from core.dependencies import get_db
from api.admin import require_admin


router = APIRouter(
    prefix="/api/admin/customers",
    tags=["Admin Customers"]
)


# Request body for activating/deactivating a customer
class CustomerStatusUpdate(BaseModel):
    is_active: bool


# 1. Get all customers + search + status filter
@router.get("")
def get_customers(
    search: str = "",
    status: str = Query(default="all", pattern="^(all|active|inactive)$"),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin)
):
    query = db.query(models.User).filter(
        models.User.role == "customer",
        models.User.is_owner.is_(False)
    )

    if search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                models.User.name.ilike(term),
                models.User.email.ilike(term)
            )
        )

    if status == "active":
        query = query.filter(models.User.is_active.is_(True))

    elif status == "inactive":
        query = query.filter(models.User.is_active.is_(False))

    total = query.count()

    customers = (
        query.order_by(models.User.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "customers": [
            {
                "id": customer.id,
                "name": customer.name,
                "email": customer.email,
                "phone": customer.phone,
                "is_active": customer.is_active,
                "created_at": customer.created_at
            }
            for customer in customers
        ]
    }


# 2. Get one customer's details
@router.get("/{customer_id}")
def get_customer_details(
    customer_id: int,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin)
):
    customer = db.query(models.User).filter(
        models.User.id == customer_id,
        models.User.role == "customer",
        models.User.is_owner.is_(False)
    ).first()

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    return {
        "id": customer.id,
        "name": customer.name,
        "email": customer.email,
        "phone": customer.phone,
        "role": customer.role,
        "is_active": customer.is_active,
        "created_at": customer.created_at
    }


# 3. Activate or deactivate a customer
@router.patch("/{customer_id}/status")
def update_customer_status(
    customer_id: int,
    data: CustomerStatusUpdate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(require_admin)
):
    customer = db.query(models.User).filter(
        models.User.id == customer_id,
        models.User.role == "customer",
        models.User.is_owner.is_(False)
    ).first()

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    customer.is_active = data.is_active

    db.commit()
    db.refresh(customer)

    return {
        "message": "Customer status updated successfully",
        "customer_id": customer.id,
        "is_active": customer.is_active
    }
