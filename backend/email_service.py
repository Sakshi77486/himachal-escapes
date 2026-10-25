
import os
import smtplib
from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()


def send_otp_email(to_email: str, otp: str):
    msg = EmailMessage()
    msg["Subject"] = "Your Himachal Escapes OTP"
    msg["From"] = os.getenv("SMTP_EMAIL")
    msg["To"] = to_email

    msg.set_content(
        f"Your verification code is {otp}. "
        "It expires in 5 minutes. Do not share it."
    )

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(
            os.getenv("SMTP_EMAIL"),
            os.getenv("SMTP_APP_PASSWORD")
        )
        server.send_message(msg)


def send_approval_email(
    to_email: str,
    owner_name: str,
    property_name: str
):
    msg = EmailMessage()
    msg["Subject"] = "Property Approved - Himachal Escapes"
    msg["From"] = os.getenv("SMTP_EMAIL")
    msg["To"] = to_email

    login_url = os.getenv(
        "OWNER_PORTAL_URL",
        "http://localhost:5173/owner/login"
    )

    msg.set_content(f"""
Hello {owner_name},

Congratulations! Your property "{property_name}" has been approved.

OWNER PORTAL LOGIN DETAILS

Login URL: {login_url}
Email: {to_email}
Password: Use the password you created during registration.

For security, your password is not included in this email.

Regards,
Himachal Escapes Team
""")

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(
            os.getenv("SMTP_EMAIL"),
            os.getenv("SMTP_APP_PASSWORD")
        )
        server.send_message(msg)

    print(f"Approval email sent successfully to {to_email}")
