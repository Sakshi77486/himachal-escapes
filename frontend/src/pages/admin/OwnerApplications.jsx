
import { useEffect, useMemo, useState } from "react";
import "./OwnerApplications.css";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const tabs = [
  "Overview", "Owner Details", "Property Details",
  "Rooms & Pricing", "Photos", "Amenities", "Documents", "Review",
];

export default function OwnerApplications() {
  const [applications, setApplications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [details, setDetails] = useState(null);
  const [photoUrls, setPhotoUrls] = useState([]);
  const [activeTab, setActiveTab] = useState("Overview");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch applications
  useEffect(() => {
    async function loadApplications() {
      try {
        const response = await fetch(`${API_URL}/api/admin/applications?status_filter=all`, {
            credentials: "include",
        });
        if (!response.ok) throw new Error("Could not load applications.");

        const data = await response.json();
        const rows = Array.isArray(data) ? data : data.applications || [];

        setApplications(rows);
        if (rows.length) setSelectedId(rows[0].application_id);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadApplications();
  }, []);

  // Fetch selected application details
  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;
    setDetails(null);
    setPhotoUrls([]);

    async function loadDetails() {
      try {
        const response = await fetch(
          `${API_URL}/api/admin/applications/${selectedId}`,
          { credentials: "include" }
        );
        if (!response.ok) throw new Error("Could not load application details.");

        const data = await response.json();
        if (!cancelled) setDetails(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }

    loadDetails();
    return () => { cancelled = true; };
  }, [selectedId]);

  // Load actual uploaded photos using the authenticated session
  useEffect(() => {
    if (!details?.photos?.length) return;

    let cancelled = false;
    const objectUrls = [];

    async function loadPhotos() {
      const urls = await Promise.all(details.photos.map(async (photo) => {
        try {
          const url = new URL(photo.url, API_URL).href;
          const response = await fetch(url, { credentials: "include" });
          if (!response.ok) return null;

          const blob = await response.blob();
          const objectUrl = URL.createObjectURL(blob);
          objectUrls.push(objectUrl);
          return objectUrl;
        } catch {
          return null;
        }
      }));

      if (!cancelled) setPhotoUrls(urls);
      else objectUrls.forEach(URL.revokeObjectURL);
    }

    loadPhotos();
    return () => {
      cancelled = true;
      objectUrls.forEach(URL.revokeObjectURL);
    };
  }, [details]);

  const selected = applications.find(
    (app) => app.application_id === selectedId
  );

  const owner = details?.owner || {};
  const property = details?.property || {};
  const photos = details?.photos || [];
  const amenities = details?.amenities || [];
  const rooms = details?.rooms || [];

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const matchesSearch = `${app.owner} ${app.property} ${app.email}`
        .toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        filter === "All" || app.status?.toLowerCase() === filter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [applications, search, filter]);

  async function updateStatus(status) {
    if (!window.confirm(`Are you sure you want to ${status} this application?`)) return;

    try {
      const response = await fetch(
        `${API_URL}/api/admin/applications/${selectedId}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: status.toLowerCase() }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Status update failed.");
      }

      setApplications((previous) =>
        previous.map((app) =>
          app.application_id === selectedId
            ? { ...app, status: status.toLowerCase() }
            : app
        )
      );
      setDetails((previous) => ({
        ...previous,
        status: status.toLowerCase(),
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  const status = (details?.status || selected?.status || "pending").toLowerCase();
  const displayStatus = status.charAt(0).toUpperCase() + status.slice(1);

  function renderDetails() {
    if (!details) return <p className="oa-muted">Loading details...</p>;

    switch (activeTab) {
      case "Owner Details":
        return (
          <div className="oa-info-grid">
            <Info label="Owner Name" value={owner.name} />
            <Info label="Email" value={owner.email} />
            <Info label="Phone" value={owner.phone} />
            <Info label="User ID" value={owner.id} />
            <Info label="Submitted On" value={selected?.submitted} />
          </div>
        );

      case "Property Details":
        return (
          <div className="oa-info-grid">
            <Info label="Property Name" value={property.name} />
            <Info label="Property Type" value={property.type} />
            <Info label="Address" value={property.address} />
            <Info label="City" value={property.city} />
            <Info label="State" value={property.state} />
            <Info label="District" value={property.district} />
            <Info label="PIN Code" value={property.pincode} />
            <Info label="Landmark" value={property.landmark} />
            <Info label="Maximum Guests" value={property.max_guests} />
            <Info label="Description" value={property.description} />
          </div>
        );

      case "Rooms & Pricing":
        return (
          <>
            <div className="oa-info-grid">
              <Info label="Total Rooms" value={property.total_rooms} />
              <Info label="Nightly Price" value={property.price_per_night ? `₹${property.price_per_night}` : null} />
              <Info label="Meal Plans" value={property.meal_plan} />
              <Info label="Check-in" value={property.check_in_time} />
              <Info label="Check-out" value={property.check_out_time} />
              <Info label="Pets Allowed" value={property.pets_allowed == null ? null : property.pets_allowed ? "Yes" : "No"} />
              <Info label="Cancellation Policy" value={property.cancellation_policy} />
            </div>
            <h3>Room Details</h3>
            {rooms.length ? rooms.map((room) => (
              <div className="oa-info-grid" key={room.id}>
                <Info label="Room" value={room.name} />
                <Info label="Capacity" value={room.capacity} />
                <Info label="Quantity" value={room.quantity} />
                <Info label="Nightly Price" value={room.nightly_price ? `₹${room.nightly_price}` : null} />
              </div>
            )) : <p className="oa-muted">No room details provided.</p>}
          </>
        );

      case "Photos":
        return (
          <div>
            <h3>{photos.length} photos uploaded</h3>
            <div className="oa-photo-placeholder">
              {photos.map((photo, index) => (
                <div key={photo.id || index}>
                  {photoUrls[index] ? (
                    <img
                      src={photoUrls[index]}
                      alt={photo.caption || `Property ${index + 1}`}
                      style={{ width: "100%", height: "180px", objectFit: "cover" }}
                    />
                  ) : "Loading photo..."}
                </div>
              ))}
            </div>
          </div>
        );

      case "Amenities":
        return (
          <div className="oa-amenities">
            {amenities.length ? amenities.map((item, index) => (
              <span key={index}>✓ {typeof item === "string" ? item : item.name}</span>
            )) : <p className="oa-muted">No amenities provided.</p>}
          </div>
        );

      case "Documents":
        return <p className="oa-muted">No document information is available.</p>;

      case "Review":
        return (
          <div className="oa-review">
            <h3>Admin Review</h3>
            <p>Check the submitted information before making a decision.</p>
            <strong>Current status: {displayStatus}</strong>
            <div className="oa-actions">
              <button className="oa-accept" disabled={status !== "pending"} onClick={() => updateStatus("approved")}>Accept Application</button>
              <button className="oa-reject" disabled={status !== "pending"} onClick={() => updateStatus("rejected")}>Reject Application</button>
            </div>
          </div>
        );

      default:
        return (
          <div className="oa-overview">
            <div className="oa-property-preview">
              {photoUrls[0] ? (
                <img src={photoUrls[0]} alt="Property" style={{ width: "100%", objectFit: "cover" }} />
              ) : <div className="oa-property-image">Property Photos</div>}
              <p>{photos.length} uploaded photos</p>
            </div>
            <div className="oa-info-grid">
              <Info label="Property" value={property.name} />
              <Info label="Owner" value={owner.name} />
              <Info label="Property Type" value={property.type} />
              <Info label="Location" value={property.city || property.address} />
              <Info label="Maximum Guests" value={property.max_guests} />
              <Info label="Total Rooms" value={property.total_rooms} />
            </div>
          </div>
        );
    }
  }

  return (
    <section className="owner-applications">
      <div className="oa-heading">
        <div>
          <p className="oa-breadcrumb">Dashboard / Owner Management / Pending Approvals</p>
          <h1>Pending Owner Applications</h1>
          <p>Review and approve property owner applications.</p>
        </div>
        <span className="oa-count">
          {applications.filter((a) => a.status?.toLowerCase() === "pending").length} Pending
        </span>
      </div>

      {error && <p className="oa-muted">{error}</p>}
      {loading ? <p>Loading applications...</p> : (
        <>
          <div className="oa-toolbar">
            <input placeholder="Search owner or property..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option>All</option>
              <option>Pending</option>
              <option>Approved</option>
              <option>Rejected</option>
            </select>
          </div>

          <div className="oa-table-wrap">
            <table className="oa-table">
              <thead>
                <tr>
                  <th>Owner</th><th>Property</th><th>Location</th>
                  <th>Submitted</th><th>Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((app) => (
                  <tr key={app.application_id}>
                    <td>{app.owner}</td>
                    <td>{app.property}</td>
                    <td>{app.location || app.address}</td>
                    <td>{app.submitted}</td>
                    <td><span className={`oa-status ${app.status?.toLowerCase()}`}>{app.status}</span></td>
                    <td>
                      <button className="oa-view" onClick={() => {
                        setSelectedId(app.application_id);
                        setActiveTab("Overview");
                      }}>View</button>
                    </td>
                  </tr>
                ))}
                {!filteredApplications.length && (
                  <tr><td colSpan="6" className="oa-empty">No applications found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selected && (
        <div className="oa-details">
          <div className="oa-details-heading">
            <div>
              <h2>Application Details</h2>
              <p>{selected.owner} · {selected.property}</p>
            </div>
            <span className={`oa-status ${status}`}>{displayStatus}</span>
          </div>

          <div className="oa-tabs">
            {tabs.map((tab) => (
              <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>{tab}</button>
            ))}
          </div>

          <div className="oa-tab-content">{renderDetails()}</div>

          <div className="oa-bottom-actions">
            <span>Application Status: <strong>{displayStatus}</strong></span>
            <div>
              <button className="oa-accept" disabled={status !== "pending"} onClick={() => updateStatus("approved")}>Accept</button>
              <button className="oa-reject" disabled={status !== "pending"} onClick={() => updateStatus("rejected")}>Reject</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Info({ label, value }) {
  return (
    <div className="oa-info">
      <span>{label}</span>
      <strong>{value ?? "Not provided"}</strong>
    </div>
  );
}
