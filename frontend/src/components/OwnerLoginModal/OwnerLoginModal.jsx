import { useState } from "react";
import { Link } from "react-router-dom";
import "./OwnerLoginModal.css";

export default function OwnerLoginModal({ onClose, onVerified }) {
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleContinue(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const endpoint = otpSent ? "verify" : "send";
      const body = otpSent
        ? { email, otp, name: "Partner" }
        : { email };

      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/api/otp/${endpoint}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Request failed. Please try again."
        );
      }

      if (!otpSent) {
        setOtpSent(true);
        alert("OTP sent to your email.");
      } else if (data.verified) {
        alert("Email verified successfully!");
        onVerified(email);
        
      } else {
        alert(data.message || "Invalid or expired OTP.");
      }
    } catch (error) {
      alert(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="owner-popup-overlay" onClick={onClose}>
      <section
        className="owner-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-popup-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="owner-popup-close"
          onClick={onClose}
          aria-label="Close popup"
        >
          ×
        </button>

        <div className="owner-popup-image">
          <div>
            <span>HIMACHAL ESCAPES</span>
            <h2>Bring your mountain business to more travellers.</h2>
            <p>
              Partner with us to showcase your property and experiences.
            </p>
          </div>
        </div>

        <div className="owner-popup-content">
          <Link to="/" className="owner-popup-brand">
            △ HIMACHAL ESCAPES
          </Link>

          <p className="owner-popup-eyebrow">PARTNER PORTAL</p>

          <h2 id="owner-popup-title">
            {otpSent ? "Enter verification code" : "Welcome, partner"}
          </h2>

          <p className="owner-popup-description">
            {otpSent
              ? `Enter the OTP sent to ${email}`
              : "Enter your email address to continue."}
          </p>

          <form onSubmit={handleContinue}>
            {!otpSent ? (
              <>
                <label className="owner-popup-label" htmlFor="owner-email">
                  Email address
                </label>
                <input
                  id="owner-email"
                  className="owner-popup-otp"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </>
            ) : (
              <>
                <label className="owner-popup-label" htmlFor="owner-otp">
                  One-time password (OTP)
                </label>
                <input
                  id="owner-otp"
                  className="owner-popup-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(event) =>
                    setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="Enter 6-digit OTP"
                  autoComplete="one-time-code"
                  required
                />
              </>
            )}

            <button
              type="submit"
              className="owner-popup-primary"
              disabled={
                loading ||
                (otpSent && otp.length !== 6)
              }
            >
              {loading
                ? "Please wait..."
                : otpSent
                ? "Verify OTP"
                : "Continue"}
            </button>
          </form>

          {otpSent && (
            <button
              type="button"
              className="owner-popup-back"
              onClick={() => {
                setOtpSent(false);
                setOtp("");
              }}
            >
              Change email address
            </button>
          )}

          <p className="owner-popup-note">
            Partner registration and business approval will be available in
            the next step.
          </p>

          <button
            type="button"
            className="owner-popup-home"
            onClick={onClose}
          >
            Back to homepage
          </button>
        </div>
      </section>
    </div>
  );
}
