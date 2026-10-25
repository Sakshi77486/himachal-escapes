
import secrets

from sqlalchemy.orm import Session

from models import User
from core.security import hash_password, verify_password


# Generate one dummy Argon2 hash when the application starts.
# It is reused for login attempts involving nonexistent accounts.
DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(32))


def authenticate_user(
    db: Session,
    email: str,
    password: str,
) -> User | None:

    user = db.query(User).filter(
        User.email == email
    ).first()

    # Use the real hash if available; otherwise use the dummy hash.
    password_hash = (
        user.password_hash
        if user and user.password_hash
        else DUMMY_PASSWORD_HASH
    )

    # Always perform Argon2 verification.
    password_is_valid = verify_password(password, password_hash)

    # Return the same result for invalid credentials and inactive accounts.
    if (
        user is None
        or not user.password_hash
        or not password_is_valid
        or not user.is_active
    ):
        return None

    return user
