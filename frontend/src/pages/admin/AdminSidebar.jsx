
import "./AdminSidebar.css";

const navigation = [
  {
    name: "Dashboard",
    icon: "▦",
  },
  {
    name: "Bookings",
    icon: "▤",
    children: [
      "All Bookings",
      "Resort Bookings",
      "Café Bookings",
      "Today's Check-ins",
      "Today's Check-outs",
    ],
  },
  {
    name: "Property Management",
    icon: "⌂",
    children: [
      "All Properties",
      "Property Approvals",
      "Rooms",
    ],
  },
  {
    name: "Café Management",
    icon: "☕",
    children: [
      "All Cafés",
      "Café Approvals",
      "Menus",
    ],
  },
  {
    name: "Customer Management",
    icon: "♙",
    children: [
      "All Customers",
      "Customer Reviews",
    ],
  },
  {
    name: "Owner Management",
    icon: "♧",
    children: [
      "All Owners",
      "Owner Applications",
      "Owner Performance",
    ],
  },
  {
    name: "Payments & Refunds",
    icon: "₹",
  },
  {
    name: "Reports & Analytics",
    icon: "▥",
  },
  {
    name: "Content Management",
    icon: "▧",
  },
  {
    name: "Settings",
    icon: "⚙",
  },
];

export default function AdminSidebar({
  activePage,
  setActivePage,
  expandedMenu,
  setExpandedMenu,
  sidebarOpen,
  onLogout,
}) {
  const handleMenuClick = (item) => {
    if (item.children) {
      setExpandedMenu(
        expandedMenu === item.name ? "" : item.name
      );
    } else {
      setActivePage(item.name);
    }
  };

  const handleSubmenuClick = (child) => {
    setActivePage(child);
    setSidebarOpenIfNeeded();
  };

  const setSidebarOpenIfNeeded = () => {
    // Sidebar visibility is controlled by AdminDashboard.
    // Page selection does not change the desktop layout.
  };

  return (
    <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
      <div className="admin-brand">
        <span className="brand-icon">◆</span>
        <span>
          HIMACHAL <strong>ESCAPES</strong>
        </span>
      </div>

      <div className="admin-search">
        <span>⌕</span>
        <input
          type="text"
          placeholder="Search menu..."
        />
      </div>

      <nav className="admin-navigation">
        {navigation.map((item) => (
          <div key={item.name}>
            <button
              type="button"
              className={`admin-nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => handleMenuClick(item)}
            >
              <span className="nav-icon">{item.icon}</span>

              <span>{item.name}</span>

              {item.children && (
                <span className="nav-arrow">
                  {expandedMenu === item.name ? "⌄" : "›"}
                </span>
              )}
            </button>

            {item.children && expandedMenu === item.name && (
              <div className="admin-submenu">
                {item.children.map((child) => (
                  <button
                    type="button"
                    key={child}
                    className={
                      activePage === child ? "active" : ""
                    }
                    onClick={() => handleSubmenuClick(child)}
                  >
                    {child}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      <button
        type="button"
        className="admin-logout"
        onClick={onLogout}
      >
        ↪ Logout
      </button>
    </aside>
  );
}
