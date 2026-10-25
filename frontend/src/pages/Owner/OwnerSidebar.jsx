
import "./OwnerSidebar.css";

const menuItems = [
  { name: "Dashboard", icon: "⌂", group: "OVERVIEW" },
  { name: "My Property", icon: "⌂", group: "PROPERTY" },
  { name: "Rooms & Pricing", icon: "▦", group: "PROPERTY" },
  { name: "Availability", icon: "▣", group: "PROPERTY" },
  { name: "Bookings", icon: "▤", group: "BOOKING" },
  { name: "Walk-in Booking", icon: "+", group: "BOOKING" },
  { name: "Guests", icon: "♙", group: "BOOKING" },
  { name: "Café & Menu", icon: "☕", group: "SERVICES" },
  { name: "Experiences", icon: "♧", group: "SERVICES" },
  { name: "Payments", icon: "₹", group: "FINANCE" },
  { name: "Reports", icon: "▥", group: "FINANCE" },
  { name: "Settings", icon: "⚙", group: "ACCOUNT" },
];

export default function OwnerSidebar({
  ownerName,
  activePage,
  setActivePage,
  onLogout,
}) {
  const groups = [
    "OVERVIEW",
    "PROPERTY",
    "BOOKING",
    "SERVICES",
    "FINANCE",
    "ACCOUNT",
  ];

  return (
    <aside className="owner-sidebar">
      <div className="owner-brand">
        <h2>HIMACHAL</h2>
        <span>ESCAPES · OWNER</span>
      </div>

      <div className="owner-profile">
        <div className="owner-avatar">
          {ownerName?.charAt(0)?.toUpperCase() || "O"}
        </div>
        <div>
          <strong>{ownerName}</strong>
          <small>Property Owner</small>
        </div>
      </div>

      <nav className="owner-navigation">
        {groups.map((group) => (
          <div key={group}>
            <p className="owner-group-title">{group}</p>

            {menuItems
              .filter((item) => item.group === group)
              .map((item) => (
                <button
                  key={item.name}
                  className={activePage === item.name ? "active" : ""}
                  onClick={() => setActivePage(item.name)}
                >
                  <span>{item.icon}</span>
                  {item.name}
                </button>
              ))}
          </div>
        ))}
      </nav>

      <button className="owner-logout" onClick={onLogout}>
        ↪ Logout
      </button>
    </aside>
  );
}
