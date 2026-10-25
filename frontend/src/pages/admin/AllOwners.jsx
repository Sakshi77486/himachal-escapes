
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AllOwners.css";

const API_URL = "http://localhost:8000";

export default function AllOwners() {
  const navigate = useNavigate();
  const [owners, setOwners] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedOwner, setSelectedOwner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOwners = async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        search,
        status,
        skip: "0",
        limit: "100",
      });

      const response = await fetch(
        `${API_URL}/api/admin/owners?${params}`,
        { credentials: "include" }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/admin/login");
        return;
      }

      if (!response.ok) throw new Error("Unable to load owners.");

      const data = await response.json();
      setOwners(data.owners || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOwners();
  }, [status]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchOwners();
  };

  const viewOwner = async (id) => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/owners/${id}`,
        { credentials: "include" }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/admin/login");
        return;
      }

      if (!response.ok) throw new Error("Unable to load owner.");

      setSelectedOwner(await response.json());
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleStatus = async (owner) => {
    const action = owner.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} this owner?`))
      return;

    try {
      setUpdatingId(owner.id);

      const response = await fetch(
        `${API_URL}/api/admin/owners/${owner.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: !owner.is_active }),
        }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/admin/login");
        return;
      }

      if (!response.ok) throw new Error("Unable to update owner.");

      setSelectedOwner(null);
      await fetchOwners();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const active = owners.filter(o => o.is_active).length;
  const inactive = owners.length - active;

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-IN")
      : "—";

  return (
    <section className="owners-page">
      <div className="owners-heading">
        <p>HIMACHAL ESCAPES / OWNER MANAGEMENT</p>
        <h1>All Owners</h1>
        <span>View and manage registered property owners.</span>
      </div>

      <div className="owners-stats">
        <div><span>Total Owners</span><h2>{owners.length}</h2></div>
        <div><span>Active Owners</span><h2>{active}</h2></div>
        <div><span>Inactive Owners</span><h2>{inactive}</h2></div>
      </div>

      <div className="owners-panel">
        <div className="owners-toolbar">
          <div>
            <h2>Owner Directory</h2>
            <p>Registered property owners</p>
          </div>

          <form onSubmit={handleSearch}>
            <input
              placeholder="Search name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <button>Search</button>
          </form>

          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {error && <p className="owners-error">{error}</p>}

        {loading ? (
          <p className="owners-empty">Loading owners...</p>
        ) : owners.length === 0 ? (
          <p className="owners-empty">No owners found.</p>
        ) : (
          <div className="owners-table-wrap">
            <table className="owners-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Property</th>
                  <th>Status</th>
                  <th>Joined On</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {owners.map((owner, index) => (
                  <tr key={owner.id}>
                    <td>{index + 1}</td>
                    <td>{owner.name || "Unnamed"}</td>
                    <td>{owner.email}</td>
                    <td>{owner.phone || "—"}</td>
                    <td>{owner.property_name || "—"}</td>
                    <td>
                      <span className={`owner-status ${owner.is_active ? "active" : "inactive"}`}>
                        {owner.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>{formatDate(owner.created_at)}</td>
                    <td>
                      <div className="owner-actions">
                        <button onClick={() => viewOwner(owner.id)}>View</button>
                        <button
                          disabled={updatingId === owner.id}
                          onClick={() => toggleStatus(owner)}
                        >
                          {updatingId === owner.id
                            ? "Updating..."
                            : owner.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOwner && (
        <div className="owner-modal-overlay" onClick={() => setSelectedOwner(null)}>
          <div className="owner-modal" onClick={e => e.stopPropagation()}>
            <button className="owner-close" onClick={() => setSelectedOwner(null)}>×</button>
            <p>OWNER PROFILE</p>
            <h2>{selectedOwner.name || "Unnamed Owner"}</h2>
            {["id", "email", "phone"].map(key => (
                <p key={key}>
                    <span>{key}</span>
                    <strong>{selectedOwner[key] || "—"}</strong>
                </p>
                ))}

                <p>
                <span>Properties</span>
                <strong>
                    {selectedOwner.properties?.map(p => p.name).join(", ") || "No properties"}
                </strong>
                </p>
            <p>
              <span>Status</span>
              <strong>{selectedOwner.is_active ? "Active" : "Inactive"}</strong>
            </p>
            <button
              className="owner-modal-action"
              disabled={updatingId === selectedOwner.id}
              onClick={() => toggleStatus(selectedOwner)}
            >
              {selectedOwner.is_active ? "Deactivate Owner" : "Activate Owner"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
