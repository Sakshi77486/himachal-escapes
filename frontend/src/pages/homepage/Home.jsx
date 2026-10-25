
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../../components/Navbar/Navbar";
import CustomerLoginModal from "../../components/CustomerLoginModal/CustomerLoginModal";
import OwnerLoginModal from "../../components/OwnerLoginModal/OwnerLoginModal";

import { useLanguage } from "../../LanguageContext";
import { translateText } from "../../translate";

import "./Home.css";

const services = [
  {
    title: "Mountain View Stay",
    description: "Wake up to beautiful Himalayan views.",
    image:
      "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=800&q=85",
  },
  {
    title: "Luxury Mountain Resort",
    description: "Relax in comfort surrounded by nature.",
    image:
      "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=85",
  },
  {
    title: "Cozy Wooden Cottage",
    description: "Enjoy a peaceful escape in the hills.",
    image:
      "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=800&q=85",
  },
  {
    title: "Riverside Retreat",
    description: "Unwind beside the mountain river.",
    image:
      "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=85",
  },
  {
    title: "Forest Hideaway",
    description: "Find calm among the pine forests.",
    image:
      "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=800&q=85",
  },
];

const destinations = [
  {
    name: "Manali",
    description: "Mountain adventures",
    image:
      "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Shimla",
    description: "Heritage and hill views",
    image:
      "https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Kasol",
    description: "Riverside escapes",
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=700&q=85",
  },
  {
    name: "Dharamshala",
    description: "Culture and mountain scenery",
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=700&q=85",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const { language } = useLanguage();

  const checkInRef = useRef(null);
  const checkOutRef = useRef(null);
  const guestFieldRef = useRef(null);

  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");

  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);

  const [showGuests, setShowGuests] = useState(false);
  const [translated, setTranslated] = useState({});

  const [showLogin, setShowLogin] = useState(false);
  const [showOwnerLogin, setShowOwnerLogin] = useState(false);

  // Close guest popup when clicking outside or pressing Escape.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        guestFieldRef.current &&
        !guestFieldRef.current.contains(event.target)
      ) {
        setShowGuests(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setShowGuests(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Translations
  useEffect(() => {
    let active = true;

    const texts = [
      "SLOW DOWN. BREATHE DEEP. EXPLORE MORE.",
      "Your escape",
      "to the Himalayas.",
      "Discover remarkable stays, local flavours and unforgettable experiences in the mountains of Himachal Pradesh.",
      "Destination",
      "Where would you like to go?",
      "Check-in",
      "Check-out",
      "Guests",
      "Adults",
      "Children",
      "13 years & above",
      "Below 12 years",
      "Done",
      "Guest",
      "Find Stays",
      "OUR HANDPICKED STAYS",
      "Find your mountain escape.",
      "From peaceful hideaways to beautiful mountain retreats.",
      "FIND YOUR PLACE",
      "Himachal, at its most beautiful.",
      "From lively hill towns to quiet valleys, find a destination that matches your pace.",
      "TRAVEL A LITTLE DIFFERENTLY",
      "Come for the mountains. Leave with a story.",
      "Find your stay, discover the café locals love, plan a sightseeing day and arrange your journey — all through one thoughtful travel platform.",
      "Discover experiences",
      "Thoughtful journeys through Himachal Pradesh.",
      "Contact",
      "Privacy",
      "Terms",
      "Himachal Pradesh",
      "Explore stays",
      ...services.flatMap((item) => [
        item.title,
        item.description,
      ]),
      ...destinations.flatMap((item) => [
        item.name,
        item.description,
      ]),
    ];

    async function runTranslations() {
      if (language === "en") {
        setTranslated({});
        return;
      }

      for (const text of [...new Set(texts)]) {
        if (!active) return;

        try {
          const result = await translateText(text, language);

          if (active) {
            setTranslated((previous) => ({
              ...previous,
              [text]: result,
            }));
          }
        } catch (error) {
          console.error(`Translation failed for "${text}":`, error);
        }
      }
    }

    runTranslations();

    return () => {
      active = false;
    };
  }, [language]);

  const t = (text) => translated[text] || text;

  // Open native date picker when the label area is clicked.
  function openDatePicker(ref, event) {
    if (event.target.tagName === "INPUT") return;

    try {
      if (ref.current?.showPicker) {
        ref.current.showPicker();
      } else {
        ref.current?.focus();
      }
    } catch (error) {
      ref.current?.focus();
    }
  }

  // Search stays
  function handleSearch(event) {
    event.preventDefault();

    if (checkIn && checkOut && checkOut <= checkIn) {
      window.alert("Check-out must be after check-in.");
      return;
    }

    const params = new URLSearchParams({
      destination: destination.trim(),
      checkIn,
      checkOut,
      guests: String(adults + children),
      adults: String(adults),
      children: String(children),
    });

    navigate(`/stays?${params.toString()}`);
  }

  return (
    <main className="he-home">
      <Navbar
        onLoginClick={() => setShowLogin(true)}
        onPartnerClick={() => setShowOwnerLogin(true)}
      />

      {showLogin && (
        <CustomerLoginModal
          onClose={() => setShowLogin(false)}
        />
      )}

      {showOwnerLogin && (
        <OwnerLoginModal
          onClose={() => setShowOwnerLogin(false)}
          onVerified={(email) => {
            setShowOwnerLogin(false);
            navigate("/owner/register", {
              state: { email },
            });
          }}
        />
      )}

      {/* HERO */}
      <section className="he-hero">
        <video
          className="he-hero-video"
          autoPlay
          muted
          loop
          playsInline
          poster="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1800&q=85"
        >
          <source
            src="/videos/himachal-mountains.mp4"
            type="video/mp4"
          />
        </video>

        <div className="he-hero-overlay" />

        <div className="he-hero-content">
          <p className="he-eyebrow">
            {t("SLOW DOWN. BREATHE DEEP. EXPLORE MORE.")}
          </p>

          <h1>
            {t("Your escape")}
            <br />
            {t("to the Himalayas.")}
          </h1>

          <p className="he-hero-text">
            {t(
              "Discover remarkable stays, local flavours and unforgettable experiences in the mountains of Himachal Pradesh."
            )}
          </p>

          <form className="he-search" onSubmit={handleSearch}>
            {/* DESTINATION */}
            <label>
              <span>{t("Destination")}</span>
              <input
                type="text"
                placeholder={t("Where would you like to go?")}
                value={destination}
                onChange={(event) =>
                  setDestination(event.target.value)
                }
              />
            </label>

            {/* CHECK-IN */}
            <label
              onClick={(event) =>
                openDatePicker(checkInRef, event)
              }
            >
              <span>{t("Check-in")}</span>
              <input
                ref={checkInRef}
                type="date"
                value={checkIn}
                onChange={(event) => {
                  setCheckIn(event.target.value);

                  if (
                    checkOut &&
                    event.target.value &&
                    checkOut <= event.target.value
                  ) {
                    setCheckOut("");
                  }
                }}
              />
            </label>

            {/* CHECK-OUT */}
            <label
              onClick={(event) =>
                openDatePicker(checkOutRef, event)
              }
            >
              <span>{t("Check-out")}</span>
              <input
                ref={checkOutRef}
                type="date"
                min={checkIn || undefined}
                value={checkOut}
                onChange={(event) =>
                  setCheckOut(event.target.value)
                }
              />
            </label>

            {/* GUEST SELECTOR */}
            <div
              className="he-guest-field"
              ref={guestFieldRef}
              onClick={() =>
                setShowGuests((open) => !open)
              }
            >
              <span className="he-guest-label">
                {t("Guests")}
              </span>

              <button
                type="button"
                className="he-guest-trigger"
                onClick={(event) => {
                  event.stopPropagation();
                  setShowGuests((open) => !open);
                }}
                aria-expanded={showGuests}
              >
                <span>
                  {adults + children}{" "}
                  {adults + children === 1
                    ? t("Guest")
                    : t("Guests")}
                </span>

                <span className="he-guest-chevron">
                  {showGuests ? "⌃" : "⌄"}
                </span>
              </button>

              {showGuests && (
                <div
                  className="he-guest-popup"
                  role="dialog"
                  aria-label={t("Guests")}
                  onClick={(event) => event.stopPropagation()}
                >
                  {/* ADULTS */}
                  <div className="he-guest-row">
                    <div className="he-guest-description">
                      <strong>{t("Adults")}</strong>
                      <small>{t("13 years & above")}</small>
                    </div>

                    <div className="he-guest-counter">
                      <button
                        type="button"
                        disabled={adults <= 1}
                        onClick={() =>
                          setAdults((count) =>
                            Math.max(1, count - 1)
                          )
                        }
                      >
                        −
                      </button>

                      <span>{adults}</span>

                      <button
                        type="button"
                        disabled={adults + children >= 20}
                        onClick={() =>
                          setAdults((count) =>
                            Math.min(20 - children, count + 1)
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* CHILDREN */}
                  <div className="he-guest-row">
                    <div className="he-guest-description">
                      <strong>{t("Children")}</strong>
                      <small>{t("Below 12 years")}</small>
                    </div>

                    <div className="he-guest-counter">
                      <button
                        type="button"
                        disabled={children <= 0}
                        onClick={() =>
                          setChildren((count) =>
                            Math.max(0, count - 1)
                          )
                        }
                      >
                        −
                      </button>

                      <span>{children}</span>

                      <button
                        type="button"
                        disabled={adults + children >= 20}
                        onClick={() =>
                          setChildren((count) =>
                            Math.min(20 - adults, count + 1)
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* DONE */}
                  <button
                    type="button"
                    className="he-guest-done"
                    onClick={() => setShowGuests(false)}
                  >
                    {t("Done")}
                  </button>
                </div>
              )}
            </div>

            {/* SEARCH BUTTON */}
            <button
              type="submit"
              className="he-search-button"
            >
              {t("Find Stays")} <span>→</span>
            </button>
          </form>

          <div className="he-hero-note">
            <span>✧</span>
            Stays, dining and journeys — all in one place
          </div>
        </div>

        <div className="he-hero-caption">
          <span>HIMACHAL PRADESH, INDIA</span>
          <span>31° N · THE HIMALAYAS</span>
        </div>
      </section>

      {/* STATIC STAYS */}
      <section className="he-services" id="database-stays">
        <div className="he-section-heading">
          <div>
            <p className="he-kicker">
              {t("OUR HANDPICKED STAYS")}
            </p>

            <h2>{t("Find your mountain escape.")}</h2>

            <p className="he-section-description">
              {t(
                "From peaceful hideaways to beautiful mountain retreats."
              )}
            </p>
          </div>
        </div>

        <div className="he-service-grid">
          {services.map((stay) => (
            <article
              className="he-service-card"
              key={stay.title}
            >
              <img
                src={stay.image}
                alt={t(stay.title)}
                loading="lazy"
              />

              <div className="he-service-shade" />

              <div className="he-service-content">
                <h3>{t(stay.title)}</h3>
                <p>{t(stay.description)}</p>

                <button
                  type="button"
                  onClick={() => navigate("/stays")}
                >
                  {t("Explore stays")} →
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* DESTINATIONS */}
      <section
        className="he-destinations"
        id="destinations"
      >
        <div className="he-section-heading he-destination-heading">
          <div>
            <p className="he-kicker">
              {t("FIND YOUR PLACE")}
            </p>

            <h2>
              {t("Himachal, at its most beautiful.")}
            </h2>

            <p className="he-section-description">
              {t(
                "From lively hill towns to quiet valleys, find a destination that matches your pace."
              )}
            </p>
          </div>
        </div>

        <div className="he-destination-grid">
          {destinations.map((place, index) => (
            <a
              href={`/destinations/${place.name.toLowerCase()}`}
              className="he-destination-card"
              key={place.name}
            >
              <img
                src={place.image}
                alt={t(place.name)}
                loading="lazy"
              />

              <div className="he-destination-shade" />

              <div className="he-destination-info">
                <span>0{index + 1}</span>
                <h3>{t(place.name)}</h3>
                <p>{t(place.description)}</p>
              </div>

              <span className="he-destination-arrow">
                ↗
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* STORY */}
      <section className="he-story">
        <div className="he-story-copy">
          <p className="he-kicker">
            {t("TRAVEL A LITTLE DIFFERENTLY")}
          </p>

          <h2>
            {t("Come for the mountains. Leave with a story.")}
          </h2>

          <p>
            {t(
              "Find your stay, discover the café locals love, plan a sightseeing day and arrange your journey — all through one thoughtful travel platform."
            )}
          </p>

          <button
            type="button"
            onClick={() => navigate("/experiences")}
          >
            {t("Discover experiences")} <span>→</span>
          </button>
        </div>

        <div className="he-story-image">
          <img
            src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1100&q=85"
            alt="Peaceful mountain scenery"
            loading="lazy"
          />
        </div>
      </section>

      {/* FOOTER */}
      <footer className="he-footer">
        <a className="he-footer-brand" href="/home">
          △ HIMACHAL ESCAPES
        </a>

        <p>
          {t("Thoughtful journeys through Himachal Pradesh.")}
        </p>

        <div className="he-footer-links">
          <a href="/contact">{t("Contact")}</a>
          <a href="/privacy">{t("Privacy")}</a>
          <a href="/terms">{t("Terms")}</a>
        </div>

        <small>
          © {new Date().getFullYear()} Himachal Escapes
        </small>
      </footer>
    </main>
  );
}
