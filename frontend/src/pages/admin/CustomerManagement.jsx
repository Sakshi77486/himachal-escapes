
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CustomerManagement.css";

const API_URL = "http://localhost:8000";

export default function CustomerManagement() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchCustomers = async () => {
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
        `${API_URL}/api/admin/customers?${params}`,
        {
          credentials: "include",
        }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load customers.");
      }

      const data = await response.json();
      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [status]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchCustomers();
  };

  const viewCustomer = async (id) => {
    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/admin/customers/${id}`,
        {
          credentials: "include",
        }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load customer details.");
      }

      const data = await response.json();
      setSelectedCustomer(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleStatus = async (customer) => {
    const action = customer.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} this customer?`)) {
      return;
    }

    try {
      setUpdatingId(customer.id);
      setError("");

      const response = await fetch(
        `${API_URL}/api/admin/customers/${customer.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_active: !customer.is_active,
          }),
        }
      );

      if (response.status === 401 || response.status === 403) {
        navigate("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to update customer status.");
      }

      setSelectedCustomer(null);
      await fetchCustomers();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const activeCount = customers.filter(
    (customer) => customer.is_active
  ).length;

  const inactiveCount = customers.filter(
    (customer) => !customer.is_active
  ).length;

  return (
    <section className="admin-customer-content">
      <div className="customer-page-heading">
        <div>
          <p className="customer-eyebrow">
            HIMACHAL ESCAPES / CUSTOMER MANAGEMENT
          </p>
          <h1>All Customers</h1>
          <p>View and manage registered customer accounts.</p>
        </div>
      </div>

      <div className="customer-summary-grid">
        <div className="customer-summary-card">
          <span>Total Matching Customers</span>
          <strong>{customers.length}</strong>
        </div>

        <div className="customer-summary-card">
          <span>Active Customers in Results</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="customer-summary-card">
          <span>Inactive Customers in Results</span>
          <strong>{inactiveCount}</strong>
        </div>
      </div>

      <div className="customer-table-panel">
        <div className="customer-toolbar">
          <div>
            <h2>Customer Directory</h2>
            <p>Customer records from your database</p>
          </div>

          <form
            className="customer-search-form"
            onSubmit={handleSearch}
          >
            <input
              type="text"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button type="submit">Search</button>
          </form>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter customers by status"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {error && (
          <div className="customer-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="customer-empty">
            Loading customers...
          </div>
        ) : customers.length === 0 ? (
          <div className="customer-empty">
            No customers found.
          </div>
        ) : (
          <div className="customer-table-wrapper">
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email Address</th>
                  <th>Phone</th>
                  <th>Joined Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-name-cell">
                        <strong>{customer.name || "Unnamed"}</strong>
                        <small>Customer #{customer.id}</small>
                      </div>
                    </td>

                    <td>{customer.email}</td>
                    <td>{customer.phone || "—"}</td>
                    <td>{formatDate(customer.created_at)}</td>

                    <td>
                      <span
                        className={`customer-status ${
                          customer.is_active ? "active" : "inactive"
                        }`}
                      >
                        {customer.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="customer-action-buttons">
                        <button
                          className="customer-view-button"
                          onClick={() => viewCustomer(customer.id)}
                        >
                          View
                        </button>

                        <button
                          className={`customer-status-button ${
                            customer.is_active ? "deactivate" : "activate"
                          }`}
                          disabled={updatingId === customer.id}
                          onClick={() => toggleStatus(customer)}
                        >
                          {updatingId === customer.id
                            ? "Updating..."
                            : customer.is_active
                              ? "Deactivate"
                              : "Activate"}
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

      {selectedCustomer && (
        <div
          className="customer-modal-overlay"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="customer-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="customer-modal-close"
              onClick={() => setSelectedCustomer(null)}
            >
              ×
            </button>

            <p className="customer-eyebrow">CUSTOMER PROFILE</p>
            <h2>{selectedCustomer.name || "Unnamed Customer"}</h2>

            <div className="customer-details-list">
              <p>
                <span>Customer ID</span>
                <strong>{selectedCustomer.id}</strong>
              </p>
              <p>
                <span>Email</span>
                <strong>{selectedCustomer.email}</strong>
              </p>
              <p>
                <span>Phone</span>
                <strong>{selectedCustomer.phone || "—"}</strong>
              </p>
              <p>
                <span>Role</span>
                <strong>{selectedCustomer.role}</strong>
              </p>
              <p>
                <span>Joined</span>
                <strong>{formatDate(selectedCustomer.created_at)}</strong>
              </p>
              <p>
                <span>Status</span>
                <strong>
                  {selectedCustomer.is_active ? "Active" : "Inactive"}
                </strong>
              </p>
            </div>

            <button
              className="customer-modal-action"
              disabled={updatingId === selectedCustomer.id}
              onClick={() => toggleStatus(selectedCustomer)}
            >
              {selectedCustomer.is_active
                ? "Deactivate Customer"
                : "Activate Customer"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
