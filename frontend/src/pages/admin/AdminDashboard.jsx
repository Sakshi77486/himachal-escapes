
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import AdminSidebar from "./AdminSidebar";
import OwnerApplications from "./OwnerApplications";
import CustomerManagement from "./CustomerManagement";
import AllOwners from "./AllOwners";

const API_URL = "http://localhost:8000";

export default function AdminDashboard() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [expandedMenu, setExpandedMenu] = useState("Bookings");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    async function fetchDashboard() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/admin/dashboard/stats`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (response.status === 401 || response.status === 403) {
          navigate("/admin/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load dashboard statistics.");
        }

        const data = await response.json();

        if (isMounted) {
          setDashboard(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  function handleNavigation(name) {
    setActivePage(name);
    setSidebarOpen(false);
  }

  async function handleLogout() {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/auth/logout`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      if (!response.ok && response.status !== 404) {
        throw new Error("Logout failed.");
      }
    } catch (err) {
      console.error(err);
    }

    navigate("/admin/login");
  }

  const stats = dashboard
    ? [
        {
          title: "Total Bookings",
          value: dashboard.bookings.total,
          icon: "▣",
          color: "blue",
        },
        {
          title: "Total Revenue",
          value:
            dashboard.payments.revenue === null
              ? "Unavailable"
              : `₹ ${dashboard.payments.revenue}`,
          icon: "₹",
          color: "green",
        },
        {
          title: "Total Refunds",
          value: "Not configured",
          icon: "↩",
          color: "orange",
        },
        {
          title: "Active Customers",
          value: dashboard.users.active_customers,
          icon: "♙",
          color: "red",
        },
        {
          title: "Total Owners",
          value: dashboard.users.total_owners,
          icon: "♙",
          color: "blue",
        },
        {
          title: "Approved Properties",
          value: dashboard.properties.approved,
          icon: "⌂",
          color: "green",
        },
        {
          title: "Pending Applications",
          value: dashboard.applications.pending,
          icon: "◷",
          color: "orange",
        },
        {
          title: "Total Cafés",
          value: dashboard.cafes.total,
          icon: "☕",
          color: "red",
        },
      ]
    : [];

  const monthlyBookings = dashboard?.bookings.monthly || [];
  const maxBookings = Math.max(
    ...monthlyBookings.map((item) => item.bookings),
    1
  );

  return (
    <div className="admin-dashboard">
      <AdminSidebar
        activePage={activePage}
        setActivePage={setActivePage}
        expandedMenu={expandedMenu}
        setExpandedMenu={setExpandedMenu}
        sidebarOpen={sidebarOpen}
        onLogout={handleLogout}
      />

      <main className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            ☰
          </button>

          <div className="admin-breadcrumb">
            Himachal Escapes / <strong>{activePage}</strong>
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">SA</div>
            <div>
              <strong>Super Admin</strong>
              <span>Administrator</span>
            </div>
          </div>
        </header>

        {activePage === "Owner Applications" ? (
          <OwnerApplications />
        ) : activePage === "All Customers" ? (
          <CustomerManagement />
        ) : activePage === "All Owners" ? (
          <AllOwners />
        ) : (
          <section className="admin-content">
          
            <div className="admin-welcome">
              <div>
                <h1>Welcome, Super Admin</h1>
                <p>Here's what's happening with Himachal Escapes.</p>
              </div>

              <span className="admin-date">
                {new Date().toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            {loading && (
              <p>Loading dashboard data...</p>
            )}

            {error && (
              <div className="admin-error">
                {error}
                <button onClick={() => window.location.reload()}>
                  Retry
                </button>
              </div>
            )}

            {!loading && !error && dashboard && (
              <>
                <div className="admin-stats-grid">
                  {stats.map((stat) => (
                    <div
                      className={`admin-stat-card ${stat.color}`}
                      key={stat.title}
                    >
                      <div className="admin-stat-icon">
                        {stat.icon}
                      </div>
                      <p>{stat.title}</p>
                      <h2>{stat.value}</h2>
                    </div>
                  ))}
                </div>

                <div className="admin-chart-grid">
                  <section className="admin-panel booking-chart">
                    <div className="admin-panel-header">
                      <h2>▤ Monthly Booking Overview</h2>
                    </div>

                    {monthlyBookings.length > 0 ? (
                      <div className="admin-bar-chart">
                        {monthlyBookings.map((item) => (
                          <div
                            className="admin-bar-column"
                            key={item.month}
                          >
                            <div
                              className="admin-bar"
                              style={{
                                height: `${Math.max(
                                  (item.bookings / maxBookings) * 100,
                                  3
                                )}%`,
                              }}
                              title={`${item.bookings} bookings`}
                            />
                            <span>
                              {new Date(
                                2000,
                                item.month - 1
                              ).toLocaleString("en-IN", {
                                month: "short",
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p>No booking records available for this year.</p>
                    )}
                  </section>

                  <section className="admin-panel usage-panel">
                    <div className="admin-panel-header">
                      <h2>▣ Platform Overview</h2>
                    </div>

                    <div className="admin-platform-stats">
                      <p>
                        Total Users:{" "}
                        <strong>
                          {dashboard.users.total_customers +
                            dashboard.users.total_owners}
                        </strong>
                      </p>
                      <p>
                        Customers:{" "}
                        <strong>
                          {dashboard.users.total_customers}
                        </strong>
                      </p>
                      <p>
                        Owners:{" "}
                        <strong>
                          {dashboard.users.total_owners}
                        </strong>
                      </p>
                      <p>
                        Active Customers:{" "}
                        <strong>
                          {dashboard.users.active_customers}
                        </strong>
                      </p>
                      <p>
                        Active Owners:{" "}
                        <strong>
                          {dashboard.users.active_owners}
                        </strong>
                      </p>
                    </div>
                  </section>
                </div>

                <section className="admin-panel revenue-panel">
                  <div className="admin-panel-header">
                    <h2>₹ Revenue & Payments</h2>
                  </div>

                  <div className="admin-revenue-placeholder">
                    <h3>Revenue analytics unavailable</h3>
                    <p>
                      {dashboard.payments.message}
                    </p>
                    <p>
                      Total payment transactions:{" "}
                      {dashboard.payments.total_transactions}
                    </p>
                  </div>
                </section>

                <section className="admin-panel recent-bookings">
                  <div className="admin-panel-header">
                    <h2>▤ Booking Summary</h2>
                    <button
                      onClick={() => handleNavigation("All Bookings")}
                    >
                      View All Bookings →
                    </button>
                  </div>

                  <div className="admin-booking-summary">
                    <p>
                      Total: <strong>{dashboard.bookings.total}</strong>
                    </p>
                    <p>
                      Pending: <strong>{dashboard.bookings.pending}</strong>
                    </p>
                    <p>
                      Confirmed: <strong>{dashboard.bookings.confirmed}</strong>
                    </p>
                    <p>
                      Completed: <strong>{dashboard.bookings.completed}</strong>
                    </p>
                    <p>
                      Cancelled: <strong>{dashboard.bookings.cancelled}</strong>
                    </p>
                  </div>

                  <p>
                    Recent booking records will be connected in the
                    Booking Management module.
                  </p>
                </section>
              </>
            )}

            <footer className="admin-footer">
              © {new Date().getFullYear()} Himachal Escapes.
              All rights reserved.
            </footer>
          </section>
        )}
      </main>
    </div>
  );
}
