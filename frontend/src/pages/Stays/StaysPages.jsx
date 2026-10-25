
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useTranslations } from "../../useTranslations";

import Navbar from "../../components/Navbar/Navbar";
import CustomerLoginModal from "../../components/CustomerLoginModal/CustomerLoginModal";
import OwnerLoginModal from "../../components/OwnerLoginModal/OwnerLoginModal";

import "./StaysPages.css";
import "./StaysGlass.css";

const API_URL = "http://localhost:8000";

const STAYS_TEXT = {
  kicker: "EXPLORE OUR COLLECTION",
  heading: "Stays in Himachal Pradesh",
  subtitle: "Explore verified properties for your next getaway.",
  filters: "Filters",
  clear: "Clear All",
  destination: "Destination",
  allDestinations: "All Destinations",
  propertyType: "Property Type",
  allProperties: "All Properties",
  maximumPrice: "Maximum Price",
  guests: "Guests",
  guest: "Guest",
  loading: "Loading properties...",
  loadingDatabase: "Loading properties from database...",
  sortBy: "Sort by:",
  recentlyAdded: "Recently Added",
  priceLow: "Price: Low to High",
  priceHigh: "Price: High to Low",
  staysFound: "Stays found",
  viewDetails: "View Details",
  noImage: "Property photos not uploaded",
  locationMissing: "Location not provided",
  descriptionMissing: "No property description provided.",
  priceMissing: "Price not provided",
  maximumGuests: "Maximum Guests",
  rooms: "Rooms",
  noStays: "No stays found",
  noMatching: "No matching approved property is available.",
  reset: "Reset Filters",
  unableToLoad: "Unable to load properties",
  address: "Address",
  notProvided: "Not provided",
  amenities: "Amenities",
  photos: "Property Photos",
  mealPlan: "Meal Plan",
  checkIn: "Check-in",
  checkOut: "Check-out",
  cancellation: "Cancellation",
  pets: "Pets",
  allowed: "Allowed",
  notAllowed: "Not allowed",
  bookNow: "Book Now",
  home: "Home",
  stays: "Stays",
  contact: "Contact",
  footerText: "Your mountain journey begins here.",
  allRights: "All rights reserved.",
};

const getImageUrl = (url) => {
  if (!url) return "";
  return url.startsWith("http") ? url : `${API_URL}${url}`;
};

const getCoverImage = (stay) =>
  stay.cover_image ||
  stay.photos?.find((photo) => photo.is_cover)?.url ||
  stay.photos?.[0]?.url ||
  "";

// Collect all uploaded images for one property.
// Cover image is placed first and duplicate URLs are removed.
const getStayImages = (stay) => {
  const cover =
    stay.cover_image ||
    stay.photos?.find((photo) => photo.is_cover)?.url ||
    stay.photos?.[0]?.url;

  const photos = (stay.photos || [])
    .map((photo) =>
      typeof photo === "string" ? photo : photo?.url
    )
    .filter(Boolean);

  return [...new Set([cover, ...photos].filter(Boolean))];
};

// Automatic image slider for each property card.
function StayImageCarousel({ stay }) {
  const images = useMemo(() => getStayImages(stay), [stay]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex(0);
  }, [stay.id]);

  useEffect(() => {
    if (images.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((previousIndex) =>
        (previousIndex + 1) % images.length
      );
    }, 3500);

    return () => clearInterval(interval);
  }, [images.length]);

  if (images.length === 0) {
    return (
      <div className="he-stay-no-image">
        <span>△</span>
        <strong>{stay.name}</strong>
        <small>Property photos not uploaded</small>
      </div>
    );
  }

  return (
    <div className="he-stay-image-slider">
      <div
        className="he-stay-image-track"
        style={{
          transform: `translateX(-${currentIndex * 100}%)`,
        }}
      >
        {images.map((image, index) => (
          <div className="he-stay-image-slide" key={`${image}-${index}`}>
            <img
              src={getImageUrl(image)}
              alt={`${stay.name} - Photo ${index + 1}`}
              loading="lazy"
            />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <div className="he-stay-slider-dots">
          {images.map((image, index) => (
            <span
              key={`${image}-dot-${index}`}
              className={currentIndex === index ? "active" : ""}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const getPrice = (stay) => {
  if (stay.price_per_night != null) {
    return Number(stay.price_per_night);
  }

  const roomPrices = (stay.rooms || [])
    .filter(
      (room) => room.is_active !== false && room.nightly_price != null
    )
    .map((room) => Number(room.nightly_price))
    .filter((price) => Number.isFinite(price) && price > 0);

  return roomPrices.length ? Math.min(...roomPrices) : null;
};

const getCapacity = (stay) => {
  if (stay.max_guests != null) {
    return Number(stay.max_guests);
  }

  const capacities = (stay.rooms || [])
    .map((room) => Number(room.capacity))
    .filter((capacity) => capacity > 0);

  return capacities.length ? Math.max(...capacities) : null;
};

export default function StaysPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const t = useTranslations(STAYS_TEXT);

  const [stays, setStays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [destination, setDestination] = useState(
    searchParams.get("destination") || "All Destinations"
  );

  const [guests, setGuests] = useState(
    Math.max(1, Number(searchParams.get("guests")) || 1)
  );

  const [maxPrice, setMaxPrice] = useState(null);
  const [selectedType, setSelectedType] = useState("All");
  const [sortBy, setSortBy] = useState("recent");
  const [view, setView] = useState("grid");

  const [selectedStay, setSelectedStay] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showOwnerLogin, setShowOwnerLogin] = useState(false);

  // Fetch actual approved properties from database.
  useEffect(() => {
    let active = true;

    async function fetchStays() {
      try {
        const response = await fetch(`${API_URL}/api/properties`);

        if (!response.ok) {
          throw new Error("Could not load properties.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid property data received.");
        }

        if (active) {
          setStays(
            data.filter((property) => property.status === "approved")
          );
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchStays();

    return () => {
      active = false;
    };
  }, []);

  // Build filters from actual database data.
  const destinations = useMemo(
    () =>
      [
        ...new Set(
          stays.map((stay) => stay.city?.trim()).filter(Boolean)
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [stays]
  );

  const propertyTypes = useMemo(
    () =>
      [
        ...new Set(
          stays.map((stay) => stay.property_type).filter(Boolean)
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [stays]
  );

  const priceCeiling = useMemo(() => {
    const prices = stays
      .map(getPrice)
      .filter((price) => price != null && Number.isFinite(price));

    return prices.length ? Math.ceil(Math.max(...prices)) : 20000;
  }, [stays]);

  const activeMaxPrice = maxPrice ?? priceCeiling;

  const filteredStays = useMemo(() => {
    const result = stays.filter((stay) => {
      const price = getPrice(stay);
      const capacity = getCapacity(stay);

      const matchesDestination =
        destination === "All Destinations" ||
        stay.city?.toLowerCase() === destination.toLowerCase();

      const matchesType =
        selectedType === "All" ||
        stay.property_type?.toLowerCase() === selectedType.toLowerCase();

      const matchesPrice =
        price == null || price <= activeMaxPrice;

      const matchesGuests =
        capacity == null || capacity >= guests;

      return (
        matchesDestination &&
        matchesType &&
        matchesPrice &&
        matchesGuests
      );
    });

    if (sortBy === "price-low") {
      result.sort((a, b) => {
        const priceA = getPrice(a);
        const priceB = getPrice(b);

        if (priceA == null) return 1;
        if (priceB == null) return -1;

        return priceA - priceB;
      });
    }

    if (sortBy === "price-high") {
      result.sort((a, b) => {
        const priceA = getPrice(a);
        const priceB = getPrice(b);

        if (priceA == null) return 1;
        if (priceB == null) return -1;

        return priceB - priceA;
      });
    }

    if (sortBy === "recent") {
      result.sort(
        (a, b) =>
          new Date(b.created_at) - new Date(a.created_at)
      );
    }

    return result;
  }, [
    stays,
    destination,
    selectedType,
    activeMaxPrice,
    guests,
    sortBy,
  ]);

  function resetFilters() {
    setDestination("All Destinations");
    setSelectedType("All");
    setMaxPrice(null);
    setGuests(1);
    setSortBy("recent");
    setSearchParams({});
  }

  function openBooking(stay) {
    setSelectedStay(stay);
    setShowLogin(true);
  }

  function formatPrice(price) {
    return Number(price).toLocaleString("en-IN");
  }

  function getLocation(stay) {
    return [stay.city, stay.district, stay.state]
      .filter(Boolean)
      .join(", ");
  }

  return (
    <main className="he-stays-page">
      <Navbar
        onLoginClick={() => setShowLogin(true)}
        onPartnerClick={() => setShowOwnerLogin(true)}
      />

      <section className="he-stays-listing">
        <div className="he-stays-listing-heading">
          <div>
            <span className="he-stays-kicker">{t.kicker}</span>
            <h2>{t.heading}</h2>
            <p>{t.subtitle}</p>
          </div>

          <div className="he-stays-view-buttons">
            <button
              className={view === "grid" ? "active" : ""}
              onClick={() => setView("grid")}
              aria-label="Grid view"
            >
              ▦
            </button>

            <button
              className={view === "list" ? "active" : ""}
              onClick={() => setView("list")}
              aria-label="List view"
            >
              ☰
            </button>
          </div>
        </div>

        <div className="he-stays-results">
          <aside className="he-stays-sidebar he-glass">
            <div className="he-filter-heading">
              <h3>{t.filters}</h3>
              <button onClick={resetFilters}>{t.clear}</button>
            </div>

            <div className="he-filter-group">
              <h4>{t.destination}</h4>

              <label className="he-filter-option">
                <input
                  type="radio"
                  name="destination"
                  checked={destination === "All Destinations"}
                  onChange={() => setDestination("All Destinations")}
                />
                {t.allDestinations}
              </label>

              {destinations.map((place) => (
                <label className="he-filter-option" key={place}>
                  <input
                    type="radio"
                    name="destination"
                    checked={destination === place}
                    onChange={() => setDestination(place)}
                  />
                  {place}
                </label>
              ))}
            </div>

            <div className="he-filter-group">
              <h4>{t.propertyType}</h4>

              <label className="he-filter-option">
                <input
                  type="radio"
                  name="propertyType"
                  checked={selectedType === "All"}
                  onChange={() => setSelectedType("All")}
                />
                {t.allProperties}
              </label>

              {propertyTypes.map((type) => (
                <label className="he-filter-option" key={type}>
                  <input
                    type="radio"
                    name="propertyType"
                    checked={selectedType === type}
                    onChange={() => setSelectedType(type)}
                  />
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </label>
              ))}
            </div>

            <div className="he-filter-group">
              <h4>{t.maximumPrice}</h4>
              <strong>₹{formatPrice(activeMaxPrice)}</strong>

              <input
                className="he-price-slider"
                type="range"
                min="0"
                max={priceCeiling || 20000}
                step={priceCeiling > 10000 ? 500 : 100}
                value={activeMaxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
              />

              <div className="he-price-labels">
                <span>₹0</span>
                <span>₹{formatPrice(priceCeiling)}</span>
              </div>
            </div>

            <div className="he-filter-group">
              <h4>{t.guests}</h4>

              <div className="guest-counter">
                <button
                  type="button"
                  onClick={() =>
                    setGuests((value) => Math.max(1, value - 1))
                  }
                  disabled={guests <= 1}
                  aria-label="Decrease guests"
                >
                  −
                </button>

                <strong>
                  {guests} {guests === 1 ? t.guest : t.guests}
                </strong>

                <button
                  type="button"
                  onClick={() => setGuests((value) => value + 1)}
                  aria-label="Increase guests"
                >
                  +
                </button>
              </div>
            </div>
          </aside>

          <div className="he-stays-main">
            <div className="he-stays-toolbar">
              <h3>
                {loading
                  ? t.loading
                  : `${filteredStays.length} ${t.staysFound}`}
              </h3>

              <label>
                {t.sortBy}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="recent">{t.recentlyAdded}</option>
                  <option value="price-low">{t.priceLow}</option>
                  <option value="price-high">{t.priceHigh}</option>
                </select>
              </label>
            </div>

            {loading && (
              <div className="he-stays-empty">
                {t.loadingDatabase}
              </div>
            )}

            {!loading && error && (
              <div className="he-stays-empty">
                <h3>{t.unableToLoad}</h3>
                <p>{error}</p>
              </div>
            )}

            {!loading && !error && filteredStays.length > 0 && (
              <div
                className={`he-stays-cards ${
                  view === "list" ? "list-view" : ""
                }`}
              >
                {filteredStays.map((stay) => {
                  const price = getPrice(stay);
                  const capacity = getCapacity(stay);

                  return (
                    <article className="he-stay-card" key={stay.id}>
                      <div className="he-stay-image">
                        <StayImageCarousel stay={stay} />

                        <span className="he-stay-type">
                          {stay.property_type}
                        </span>
                      </div>

                      <div className="he-stay-information">
                        <div className="he-stay-location">
                          {getLocation(stay) || t.locationMissing}
                        </div>

                        <h3>{stay.name}</h3>

                        <p className="he-stay-description">
                          {stay.description || t.descriptionMissing}
                        </p>

                        <div className="he-stay-details">
                          <span>
                            {capacity ?? t.notProvided} {t.maximumGuests}
                          </span>

                          {stay.total_rooms != null && (
                            <span>
                              {stay.total_rooms} {t.rooms}
                            </span>
                          )}
                        </div>

                        <div className="he-stay-bottom">
                          <div>
                            {price != null ? (
                              <>
                                <strong>₹{formatPrice(price)}</strong>
                                <small> / night</small>
                              </>
                            ) : (
                              <strong>{t.priceMissing}</strong>
                            )}
                          </div>

                          <button onClick={() => setSelectedStay(stay)}>
                            {t.viewDetails} →
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {!loading && !error && filteredStays.length === 0 && (
              <div className="he-stays-empty">
                <h3>{t.noStays}</h3>
                <p>{t.noMatching}</p>
                <button onClick={resetFilters}>{t.reset}</button>
              </div>
            )}
          </div>
        </div>
      </section>

      {selectedStay && (
        <div
          className="he-stay-modal-backdrop"
          onClick={() => setSelectedStay(null)}
        >
          <div
            className="he-stay-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="he-stay-modal-close"
              onClick={() => setSelectedStay(null)}
              aria-label="Close details"
            >
              ×
            </button>

            {getCoverImage(selectedStay) && (
              <img
                src={getImageUrl(getCoverImage(selectedStay))}
                alt={selectedStay.name}
              />
            )}

            <div className="he-stay-modal-content">
              <span className="he-stays-kicker">
                {getLocation(selectedStay) || t.locationMissing}
              </span>

              <h2>{selectedStay.name}</h2>

              <p>
                {selectedStay.description || t.descriptionMissing}
              </p>

              <p>
                <strong>{t.address}:</strong>{" "}
                {selectedStay.address || t.notProvided}
              </p>

              <div className="he-stay-details">
                <span>
                  {t.maximumGuests}: {getCapacity(selectedStay) ?? t.notProvided}
                </span>

                {selectedStay.total_rooms != null && (
                  <span>
                    {t.rooms}: {selectedStay.total_rooms}
                  </span>
                )}
              </div>

              {selectedStay.amenities?.length > 0 && (
                <div>
                  <h3>{t.amenities}</h3>
                  <ul>
                    {selectedStay.amenities.map((amenity) => (
                      <li key={amenity}>{amenity}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedStay.photos?.length > 0 && (
                <div>
                  <h3>{t.photos}</h3>

                  <div className="he-stay-photo-gallery">
                    {selectedStay.photos.map((photo) => (
                      <img
                        key={photo.id}
                        src={getImageUrl(photo.url)}
                        alt={photo.caption || selectedStay.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="he-stay-details">
                {selectedStay.meal_plan && (
                  <span>
                    {t.mealPlan}: {selectedStay.meal_plan}
                  </span>
                )}

                {selectedStay.check_in_time && (
                  <span>
                    {t.checkIn}: {selectedStay.check_in_time}
                  </span>
                )}

                {selectedStay.check_out_time && (
                  <span>
                    {t.checkOut}: {selectedStay.check_out_time}
                  </span>
                )}

                {selectedStay.cancellation_policy && (
                  <span>
                    {t.cancellation}: {selectedStay.cancellation_policy}
                  </span>
                )}

                {selectedStay.pets_allowed != null && (
                  <span>
                    {t.pets}:{" "}
                    {selectedStay.pets_allowed ? t.allowed : t.notAllowed}
                  </span>
                )}
              </div>

              <div className="he-stay-modal-book">
                <strong>
                  {getPrice(selectedStay) != null
                    ? `₹${formatPrice(getPrice(selectedStay))} / night`
                    : t.priceMissing}
                </strong>

                <button onClick={() => openBooking(selectedStay)}>
                  {t.bookNow} →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showLogin && (
        <CustomerLoginModal onClose={() => setShowLogin(false)} />
      )}

      {showOwnerLogin && (
        <OwnerLoginModal
          onClose={() => setShowOwnerLogin(false)}
          onVerified={(email) => {
            setShowOwnerLogin(false);
            navigate("/owner/register", { state: { email } });
          }}
        />
      )}

      <footer className="he-stays-footer">
        <h2>△ HIMACHAL ESCAPES</h2>
        <p>{t.footerText}</p>

        <div>
          <button onClick={() => navigate("/")}>{t.home}</button>
          <button onClick={() => navigate("/stays")}>{t.stays}</button>
          <a href="tel:+919217339851">{t.contact}</a>
        </div>

        <small>
          © {new Date().getFullYear()} Himachal Escapes. {t.allRights}
        </small>
      </footer>
    </main>
  );
}
