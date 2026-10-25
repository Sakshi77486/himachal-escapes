import os
import secrets
import hmac
import hashlib
from dotenv import load_dotenv
from redis_client import redis_client

load_dotenv()
OTP_SECRET = os.getenv("OTP_HMAC_SECRET")
OTP_EXPIRY = 300  # 5 minutes

def generate_otp():
    return f"{secrets.randbelow(1_000_000):06d}"

def hash_otp(email: str, otp: str) -> str:
    if not OTP_SECRET:
        raise RuntimeError("OTP_HMAC_SECRET is missing")
    message = f"{email.strip().lower()}:{otp}".encode()
    return hmac.new(
        OTP_SECRET.encode(), message, hashlib.sha256
    ).hexdigest()

def store_otp(email: str, otp: str):
    key = f"email_otp:{email.strip().lower()}"
    redis_client.set(key, hash_otp(email, otp), ex=OTP_EXPIRY)

def verify_otp(email: str, otp: str) -> bool:
    key = f"email_otp:{email.strip().lower()}"
    stored_hash = redis_client.get(key)
    if not stored_hash:
        return False
    valid = hmac.compare_digest(str(stored_hash), hash_otp(email, otp))
    if valid:
        redis_client.delete(key)
    return valid