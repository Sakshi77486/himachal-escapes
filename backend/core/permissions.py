from fastapi import Depends, HTTPException, status

from models import User
from core.dependencies import get_current_user


def require_roles(*allowed_roles: str):

    def role_checker(
        current_user: User = Depends(get_current_user),
    ) -> User:

        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource",
            )

        return current_user

    return role_checker


require_admin = require_roles("admin")
require_owner = require_roles("owner")
require_customer = require_roles("customer")