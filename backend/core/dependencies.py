from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy.orm import Session

from database import SessionLocal
from models import User
from core.tokens import decode_access_token


oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/auth/login"
)


def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")

        if not user_id or not user_id.isdigit():
            raise credentials_exception

    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(
        User.id == int(user_id),
        User.is_active.is_(True),
    ).first()

    if user is None:
        raise credentials_exception

    return user


from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import SessionLocal, engine, Base
import models
from redis_client import redis_client


from pydantic import BaseModel, EmailStr
from otp_service import generate_otp, store_otp, verify_otp
from email_service import send_otp_email

from api.admin_auth import router as admin_auth_router
from api.owner import router as owner_router

app = FastAPI(title="Himachal Booking API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(admin_auth_router)
app.include_router(owner_router)
class OTPRequest(BaseModel):
    email: EmailStr

class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp: str
    name: str = "Customer"


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.post("/api/otp/send")
def send_otp(data: OTPRequest):
    otp = generate_otp()
    store_otp(data.email, otp)
    send_otp_email(data.email, otp)
    return {"message": "OTP sent successfully"}


@app.post("/api/otp/verify")
def verify_email_otp(
    data: OTPVerifyRequest,
    db: Session = Depends(get_db)
):
    if not verify_otp(data.email, data.otp):
        return {"verified": False, "message": "Invalid or expired OTP"}

    user = db.query(models.User).filter(
        models.User.email == str(data.email)
    ).first()

    if not user:
        user = models.User(
            name=data.name,
            email=str(data.email),
            role="customer"
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return {
        "verified": True,
        "message": "OTP verified",
        "user_id": user.id,
        "name": user.name
    }

@app.get("/")
def home():
    return {"message": "Himachal Booking API is working"}

@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(__import__("sqlalchemy").text("SELECT 1"))
    return {
        "status": "ok",
        "database": "connected"
    }

@app.get("/api/properties")
def get_properties(db: Session = Depends(get_db)):
    return db.query(models.Property).filter(
        models.Property.status == "approved"
    ).all()

@app.get("/api/redis-health")
def redis_health():
    try:
        redis_client.set("himachal_test", "connected", ex=30)
        result = redis_client.get("himachal_test")
        return {"redis": "connected" if result == "connected" else "error"}
    except Exception:
        return {"redis": "connection_failed"}

def get_current_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )
    return current_user