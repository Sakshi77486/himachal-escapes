import secrets
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt

from core.config import get_settings


ALGORITHM = "HS256"
TOKEN_ISSUER = "himachal-escapes-api"
TOKEN_AUDIENCE = "himachal-escapes-api"
ACCESS_TOKEN_EXPIRE_MINUTES = 15


def create_access_token(
    subject: str,
    expires_minutes: int = ACCESS_TOKEN_EXPIRE_MINUTES,
) -> str:

    if not subject:
        raise ValueError("Token subject cannot be empty")

    now = datetime.now(timezone.utc)

    expires_at = now + timedelta(minutes=expires_minutes)

    payload = {
        "sub": subject,
        "jti": secrets.token_urlsafe(16),
        "token_type": "access",
        "iat": now,
        "exp": expires_at,
        "iss": TOKEN_ISSUER,
        "aud": TOKEN_AUDIENCE,
    }

    secret = get_settings().jwt_secret_key.get_secret_value()

    return jwt.encode(payload, secret, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict:

    secret = get_settings().jwt_secret_key.get_secret_value()

    payload = jwt.decode(
        token,
        secret,
        algorithms=[ALGORITHM],
        issuer=TOKEN_ISSUER,
        audience=TOKEN_AUDIENCE,
    )

    if payload.get("token_type") != "access":
        raise JWTError("Invalid token type")

    if not payload.get("sub") or not payload.get("jti"):
        raise JWTError("Required token claims are missing")

    return payload