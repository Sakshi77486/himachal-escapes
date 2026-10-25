from fastapi import APIRouter, Depends

from core.owner_dependencies import require_owner

router = APIRouter(
    prefix="/api/owner",
    tags=["Owner Dashboard"]
)


@router.get("/dashboard")
def owner_dashboard(owner=Depends(require_owner)):
    return {
        "message": "Owner dashboard access successful",
        "owner": owner.name,
        "email": owner.email,
    }