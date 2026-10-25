
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./OwnerDashboard.css";
import OwnerSidebar from "./OwnerSidebar";

const API_URL = "http://localhost:8000";

const emptyProperty = {
  name: "",
  property_type: "",
  description: "",
  address: "",
  city: "",
  state: "",
  district: "",
  pincode: "",
  landmark: "",
  total_rooms: 0,
  meal_plan: "",
  check_in_time: "",
  check_out_time: "",
  pets_allowed: false,
  cancellation_policy: "",
  price_per_night: 0,
  max_guests: 1,
  amenities: [],
};

export default function OwnerDashboard() {
  const [owner, setOwner] = useState(null);
  const [activePage, setActivePage] = useState("Dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [property, setProperty] = useState(emptyProperty);
  const [propertyLoading, setPropertyLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [propertyError, setPropertyError] = useState("");
  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    async function fetchOwner() {
      try {
        const response = await fetch(`${API_URL}/api/owner/dashboard`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Session expired");
        }

        setOwner(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchOwner();
  }, []);

  useEffect(() => {
    if (activePage !== "My Property") return;

    async function fetchProperty() {
      setPropertyLoading(true);
      setPropertyError("");
      setMessage("");

      try {
        const response = await fetch(`${API_URL}/api/owner/property`, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Could not load property");
        }

        setProperty({
          ...emptyProperty,
          ...data,
          amenities: data.amenities || [],
          landmark: data.landmark || "",
          check_in_time: data.check_in_time?.slice(0, 5) || "",
          check_out_time: data.check_out_time?.slice(0, 5) || "",
        });
      } catch (err) {
        setPropertyError(err.message);
      } finally {
        setPropertyLoading(false);
      }
    }

    fetchProperty();
  }, [activePage]);

  function handlePropertyChange(event) {
    const { name, value, type, checked } = event.target;

    setProperty((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function saveProperty(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setPropertyError("");

    const payload = {
      ...property,
      total_rooms: Number(property.total_rooms),
      price_per_night: Number(property.price_per_night),
      max_guests: Number(property.max_guests),
      amenities: property.amenities
        .map((item) => item.trim())
        .filter(Boolean),
    };

    try {
      const response = await fetch(`${API_URL}/api/owner/property`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not save property");
      }

      setMessage("Property details saved successfully.");
    } catch (err) {
      setPropertyError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="owner-loading">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="owner-error">
        <h2>Owner authentication required</h2>
        <p>{error}</p>
        <button onClick={() => navigate("/owner/login")}>
          Go to Login
        </button>
      </div>
    );
  }

  const ownerName = owner?.owner || "Owner";

  return (
    <div className="owner-layout">
      <OwnerSidebar
        ownerName={ownerName}
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={() => navigate("/owner/login")}
      />

      <main className="owner-main">
        <header className="owner-header">
          <div>
            <h2>{activePage}</h2>
            <p>Himachal Escapes / Owner Portal / {activePage}</p>
          </div>

          <div className="owner-header-user">
            <span>Welcome, {ownerName}</span>
            <div className="owner-avatar">
              {ownerName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <section className="owner-content">
          {activePage === "Dashboard" && (
            <>
              <div className="owner-welcome">
                <div>
                  <h1>Welcome back, {ownerName}</h1>
                  <p>Manage your property and hospitality business.</p>
                </div>
              </div>

              <div className="owner-stats">
                {[
                  "Total Bookings",
                  "Total Revenue",
                  "Pending Bookings",
                  "Property Views",
                ].map((title) => (
                  <div className="owner-stat-card" key={title}>
                    <span>{title}</span>
                    <h2>—</h2>
                    <small>Data will appear when available</small>
                  </div>
                ))}
              </div>

              <div className="owner-panel">
                <h3>Property Overview</h3>
                <p>Property information will be connected here.</p>
                <button
                  className="property-secondary-button"
                  onClick={() => setActivePage("My Property")}
                >
                  View My Property
                </button>
              </div>

              <div className="owner-panel">
                <h3>Recent Bookings</h3>
                <p>Your latest customer bookings will appear here.</p>
              </div>
            </>
          )}

          {activePage === "My Property" && (
            <div className="property-page">
              <div className="property-page-heading">
                <div>
                  <h1>Property Information</h1>
                  <p>View and update your property details.</p>
                </div>

                {property.id && (
                  <span className="property-status">
                    {property.status || "Approved"}
                  </span>
                )}
              </div>

              {propertyLoading && (
                <div className="owner-panel">
                  Loading property details...
                </div>
              )}

              {propertyError && (
                <div className="property-alert error">
                  {propertyError}
                </div>
              )}

              {!propertyLoading && !propertyError && (
                <form onSubmit={saveProperty}>
                  <div className="property-form-card">
                    <h3>Basic Information</h3>

                    <div className="property-form-grid">
                      <label>
                        Property Name
                        <input
                          name="name"
                          value={property.name}
                          onChange={handlePropertyChange}
                          required
                        />
                      </label>

                      <label>
                        Property Type
                        <input
                          name="property_type"
                          value={property.property_type}
                          onChange={handlePropertyChange}
                          required
                        />
                      </label>

                      <label className="full-width">
                        Description
                        <textarea
                          name="description"
                          value={property.description}
                          onChange={handlePropertyChange}
                          rows="4"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="property-form-card">
                    <h3>Location Details</h3>

                    <div className="property-form-grid">
                      {[
                        ["address", "Address"],
                        ["city", "City"],
                        ["state", "State"],
                        ["district", "District"],
                        ["pincode", "Pincode"],
                        ["landmark", "Landmark"],
                      ].map(([name, label]) => (
                        <label key={name}>
                          {label}
                          <input
                            name={name}
                            value={property[name] ?? ""}
                            onChange={handlePropertyChange}
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="property-form-card">
                    <h3>Stay Information</h3>

                    <div className="property-form-grid">
                      <label>
                        Total Rooms
                        <input
                          type="number"
                          min="0"
                          name="total_rooms"
                          value={property.total_rooms}
                          onChange={handlePropertyChange}
                        />
                      </label>

                      <label>
                        Maximum Guests
                        <input
                          type="number"
                          min="1"
                          name="max_guests"
                          value={property.max_guests}
                          onChange={handlePropertyChange}
                        />
                      </label>

                      <label>
                        Meal Plan
                        <input
                          name="meal_plan"
                          value={property.meal_plan}
                          onChange={handlePropertyChange}
                        />
                      </label>

                      <label>
                        Price Per Night (₹)
                        <input
                          type="number"
                          min="0"
                          name="price_per_night"
                          value={property.price_per_night}
                          onChange={handlePropertyChange}
                        />
                      </label>

                      <label>
                        Check-in Time
                        <input
                          type="time"
                          name="check_in_time"
                          value={property.check_in_time}
                          onChange={handlePropertyChange}
                        />
                      </label>

                      <label>
                        Check-out Time
                        <input
                          type="time"
                          name="check_out_time"
                          value={property.check_out_time}
                          onChange={handlePropertyChange}
                        />
                      </label>

                      <label>
                        Cancellation Policy
                        <input
                          name="cancellation_policy"
                          value={property.cancellation_policy}
                          onChange={handlePropertyChange}
                        />
                      </label>

                      <label className="property-checkbox">
                        <input
                          type="checkbox"
                          name="pets_allowed"
                          checked={Boolean(property.pets_allowed)}
                          onChange={handlePropertyChange}
                        />
                        Pets Allowed
                      </label>
                    </div>
                  </div>

                  <div className="property-form-card">
                    <h3>Amenities</h3>
                    <label>
                      Amenities (one per line)
                      <textarea
                        rows="6"
                        value={property.amenities.join("\n")}
                        onChange={(event) =>
                          setProperty((previous) => ({
                            ...previous,
                            amenities: event.target.value.split("\n"),
                          }))
                        }
                        placeholder={"Free Wi-Fi\nHeater\nMountain view"}
                      />
                    </label>
                  </div>

                  {message && (
                    <div className="property-alert success">
                      {message}
                    </div>
                  )}

                  <div className="property-save-row">
                    <button
                      type="submit"
                      className="property-save-button"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activePage !== "Dashboard" && activePage !== "My Property" && (
            <div className="owner-panel">
              <h3>{activePage}</h3>
              <p>
                This section will be developed and connected to your backend
                in the next steps.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
