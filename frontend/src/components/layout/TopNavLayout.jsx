import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import NotificationBell from "./NotificationBell.jsx";
import "./TopNavLayout.css";

const MENUS = {
  super_admin: [
    {
      label: "Academics",
      items: [
        { to: "/programs", label: "Programs" },
        { to: "/curriculum", label: "Curriculum" },
        { to: "/batches", label: "Batches" },
        { to: "/assessments", label: "Assessments" },
        { to: "/projects", label: "Projects" },
        { to: "/live-sessions", label: "live" },
      ],
    },
    {
      label: "People",
      items: [
        { to: "/admissions", label: "Admissions" },
        { to: "/users", label: "Users" },
        { to: "/roles", label: "Roles" },
        { to: "/hr/departments", label: "HR" },
      ],
    },
    {
      label: "Finance",
      items: [
        { to: "/finance", label: "Overview" },
        { to: "/finance/invoices", label: "Invoices" },
        { to: "/finance/payments", label: "Payments" },
      ],
    },
    {
      label: "Admin",
      items: [
        { to: "/certificates", label: "Certificates" },
        { to: "/admin/notifications", label: "Broadcast" },
        { to: "/admin/audit", label: "Audit Log" },
        { to: "/live-sessions", label: "live" },
      ],
    },
  ],
  instructor: [
    {
      label: "Teaching",
      items: [
        { to: "/batches", label: "My Batches" },
        { to: "/curriculum", label: "Curriculum" },
        { to: "/assessments", label: "Assessments" },
        { to: "/projects", label: "Projects" },
      ],
    },
  ],
  mentor: [
    {
      label: "Sessions",
      items: [
        { to: "/my-sessions", label: "My Live Sessions" },
        { to: "/batches", label: "Batches" },
      ],
    },
  ],
  accountant: [
    {
      label: "Finance",
      items: [
        { to: "/finance", label: "Overview" },
        { to: "/finance/invoices", label: "Invoices" },
        { to: "/finance/payments", label: "Payments" },
        { to: "/finance/refunds", label: "Refunds" },
      ],
    },
  ],
  hr: [
    {
      label: "HR",
      items: [
        { to: "/hr/departments", label: "Departments" },
        { to: "/hr/employees", label: "Employees" },
        { to: "/hr/leave", label: "Leave Requests" },
      ],
    },
  ],
};

export default function TopNavLayout({ children }) {
  const { user, roles, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const role =
    roles.find((r) =>
      ["super_admin", "instructor", "mentor", "accountant", "hr"].includes(r),
    ) || "instructor";
  const navItems = MENUS[role] || [];

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="topnav-layout">
      <header className="topnav-header">
        <div className="topnav-inner">
          {/* Left: Hamburger (Mobile) + Logo */}
          <div className="topnav-left">
            <button
              className="topnav-hamburger"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              ☰
            </button>
            <Link to="/dashboard" className="topnav-brand">
              EBMS
            </Link>
          </div>

          {/* Middle: Desktop Nav */}
          <nav className="topnav-menu" ref={dropdownRef}>
            <Link to="/dashboard" className="topnav-link">
              Dashboard
            </Link>
            {navItems.map((menu) => (
              <div key={menu.label} className="topnav-dropdown">
                <button
                  className="topnav-dropdown-btn"
                  onClick={() =>
                    setOpenDropdown(
                      openDropdown === menu.label ? null : menu.label,
                    )
                  }
                >
                  {menu.label} ▾
                </button>
                {openDropdown === menu.label && (
                  <div className="topnav-dropdown-content">
                    {menu.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="topnav-dropdown-item"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Right: Actions */}
          <div className="topnav-actions">
            <NotificationBell />
            <span className="topnav-email">{user?.email}</span>
            <button onClick={handleLogout} className="topnav-logout">
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          className="topnav-mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="topnav-mobile-menu"
            onClick={(e) => e.stopPropagation()}
          >
            <Link to="/dashboard" className="topnav-mobile-link">
              Dashboard
            </Link>
            {navItems.map((menu) => (
              <div key={menu.label} className="topnav-mobile-group">
                <div className="topnav-mobile-label">{menu.label}</div>
                {menu.items.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="topnav-mobile-link"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <main className="topnav-main">{children}</main>
    </div>
  );
}
