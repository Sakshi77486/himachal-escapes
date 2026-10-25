
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../LanguageContext";
import "./Navbar.css";

const API_URL = "http://127.0.0.1:5000";

export default function Navbar({ onLoginClick, onPartnerClick }) {
  const { language, setLanguage } = useLanguage();

  const [menuOpen, setMenuOpen] = useState(false);

  const [languages, setLanguages] = useState([
    { code: "en", name: "English" },
  ]);

  // Close mobile menu
  const closeMenu = () => {
    setMenuOpen(false);
  };

  // Load available languages
  useEffect(() => {
    let active = true;

    async function loadLanguages() {
      try {
        const response = await fetch(`${API_URL}/languages`);

        if (!response.ok) {
          throw new Error("Could not load languages");
        }

        const data = await response.json();

        const english = data.find((item) => item.code === "en");
        const targets = new Set(["en", ...(english?.targets || [])]);

        const available = data
          .filter((item) => targets.has(item.code))
          .map((item) => ({
            code: item.code,
            name: item.name,
          }))
          .sort((a, b) => {
            if (a.code === "en") return -1;
            if (b.code === "en") return 1;

            return a.name.localeCompare(b.name);
          });

        if (active && available.length > 0) {
          setLanguages(available);

          const saved =
            localStorage.getItem("preferredLanguage") ||
            localStorage.getItem("language") ||
            "en";

          setLanguage(
            available.some((item) => item.code === saved) ? saved : "en"
          );
        }
      } catch (error) {
        console.error("LibreTranslate languages:", error);
      }
    }

    loadLanguages();

    return () => {
      active = false;
    };
  }, [setLanguage]);

  // Close menu when pressing Escape
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        closeMenu();
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function handleLanguageChange(event) {
    setLanguage(event.target.value);
  }

  // Preserve existing login functionality
  function handleLogin() {
    closeMenu();
    onLoginClick?.();
  }

  // Preserve existing partner functionality
  function handlePartner() {
    closeMenu();
    onPartnerClick?.();
  }

  return (
    <header className="he-header">

      {/* BRAND / LOGO */}
      <Link className="he-brand" to="/" onClick={closeMenu}>
        <span className="he-brand-mark">△</span>

        <span>
          <strong>HIMACHAL ESCAPES</strong>
          <small>YOUR MOUNTAIN JOURNEY</small>
        </span>
      </Link>

      {/* MOBILE HAMBURGER BUTTON */}
      <button
        type="button"
        className="he-menu-toggle"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        aria-controls="he-navigation"
      >
        <span className={`he-menu-icon ${menuOpen ? "open" : ""}`}>
          <span></span>
          <span></span>
          <span></span>
        </span>
      </button>

      {/* NAVIGATION */}
      <nav
        id="he-navigation"
        className={`he-header-actions ${menuOpen ? "is-open" : ""}`}
      >

        {/* CALL TO BOOK */}
        <a href="tel:+919217339851" onClick={closeMenu}>
          Call to Book
        </a>

        {/* PARTNER WITH US */}
        <button
          type="button"
          className="he-partner-button"
          onClick={handlePartner}
        >
          Partner with Us
        </button>

        {/* CUSTOMER SUPPORT */}
        <Link to="/contact" onClick={closeMenu}>
          Customer Support
        </Link>

        {/* LANGUAGE SELECTOR */}
        <label className="he-language">
          <span aria-hidden="true">◎</span>

          <select
            aria-label="Choose language"
            value={language || "en"}
            onChange={handleLanguageChange}
          >
            {languages.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        {/* LOGIN / SIGN UP */}
        <button
          type="button"
          className="he-login-button"
          onClick={handleLogin}
        >
          Log In / Sign Up
        </button>

      </nav>
    </header>
  );
}
