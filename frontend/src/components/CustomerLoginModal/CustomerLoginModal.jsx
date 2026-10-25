import { useState } from "react";
import "./CustomerLoginModal.css";

export default function CustomerLoginModal({ onClose, onPartnerClick }) {
  const [method, setMethod] = useState("phone");
  const [contact, setContact] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  
async function handleContinue(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const endpoint = otpSent ? "verify" : "send";

      const body = otpSent
        ? { email: contact, otp, name: "Customer" }
        : { email: contact };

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
        throw new Error(data.detail?.[0]?.msg || "Request failed");
      }

      if (!otpSent) {
        setOtpSent(true);
        alert("OTP sent to your email.");
      } else if (data.verified) {
        alert("Login successful!");
        onClose();
      } else {
        alert(data.message || "Invalid or expired OTP");
      }
    } catch (error) {
      alert(error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }


  function handlePartnerClick() {
    onClose();
    onPartnerClick();
  }

  return (
    <div
      className="customer-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="customer-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-modal-title"
      >
        <button
          type="button"
          className="customer-modal-close"
          onClick={onClose}
          aria-label="Close login"
        >
          ×
        </button>

        <div className="customer-modal-image" />

        <div className="customer-modal-content">
          <div className="customer-modal-brand">
            <span>△</span>
            <strong>HIMACHAL ESCAPES</strong>
            <small>YOUR MOUNTAIN JOURNEY</small>
          </div>

          <h2 id="customer-modal-title">Your stay comes with a perk</h2>

          <p className="customer-modal-subtitle">
            Sign up or log in for a seamless booking experience.
          </p>

          <form onSubmit={handleContinue}>
            {method === "phone" ? (
              <div className="customer-modal-contact">
                <span>🇮🇳 +91</span>
                <input
                  type="tel"
                  value={contact}
                  onChange={(event) =>
                    setContact(event.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="Enter Mobile Number"
                  aria-label="Mobile number"
                  required
                  pattern="[6-9][0-9]{9}"
                  title="Enter a valid 10-digit Indian mobile number"
                />
              </div>
            ) : (
              <input
                className="customer-modal-email"
                type="email"
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                placeholder="Enter email address"
                aria-label="Email address"
                required
              />
            )}  
            
              {method === "email" && otpSent && (
                <input
                    className="customer-modal-email"
                    type="text"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="Enter 6-digit OTP"
                    inputMode="numeric"
                    maxLength={6}
                    required
                  />
              )}


            <button
              className="customer-modal-continue"
              type="submit"
              disabled={loading}
            >
              {loading ? "Please wait..." : otpSent ? "Verify OTP" : "Continue"}
            </button>
          </form>

          <div className="customer-modal-divider">
            <span />
            OTHER LOGIN OPTIONS
            <span />
          </div>

          <button
            type="button"
            className="customer-modal-google"
            onClick={() =>
              alert("Google sign-in will be configured later.")
            }
          >
            <strong>G</strong> Continue with Google
          </button>

          <button
            type="button"
            className="customer-modal-email-option"
           onClick={() => {
            setMethod(method === "phone" ? "email" : "phone");
            setContact("");
            setOtp("");
            setOtpSent(false);
          }}
          >
            {method === "phone"
              ? "Use email instead"
              : "Use mobile number instead"}
          </button>

          <p className="customer-modal-terms">
            By proceeding, you agree to our{" "}
            <a href="/privacy" onClick={onClose}>Privacy Policy</a> and{" "}
            <a href="/terms" onClick={onClose}>Terms & Conditions</a>.
          </p>

          <button
            type="button"
            className="customer-modal-owner"
            onClick={handlePartnerClick}
          >
            
          </button>
        </div>
      </section>
    </div>
  );
}