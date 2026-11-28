import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import NotificationBell from "./NotificationBell.jsx";
import "./StudentLayout.css";

export default function StudentLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  useEffect(() => {
    if (user?.avatar_file_id) {
      setAvatarUrl(`/api/files/${user.avatar_file_id}`);
    }
  }, [user]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const Avatar = ({ size = 40 }) => {
    // If the user object has an avatar_file_id, show the image
    if (user?.avatar_file_id) {
      return (
        <img
          src={`/api/files/${user.avatar_file_id}`} // Uses the signed/public URL
          alt="Profile"
          className="student-avatar"
          style={{ width: size, height: size, objectFit: "cover" }}
        />
      );
    }
    // Fallback to initials
    return (
      <div className="student-avatar" style={{ width: size, height: size }}>
        {user?.first_name?.[0]}
        {user?.last_name?.[0]}
      </div>
    );
  };

  return (
    <div className="student-layout">
      {/* Top Header */}
      <header className="student-topbar">
        <div className="student-topbar-left">
          <button
            className="student-hamburger"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle menu"
          >
            ☰
          </button>
          <Link to="/dashboard" className="student-brand">
            EBMS
          </Link>
        </div>

        <div className="student-topbar-right">
          <NotificationBell />

          {/* Clickable Profile Widget */}
          <div
            className="student-profile-widget"
            style={{ position: "relative" }}
          >
            <button
              className="student-profile-btn"
              onClick={() => setProfileMenuOpen(!profileMenuOpen)}
            >
              <span className="student-email">{user?.email}</span>
              <Avatar size={40} />
            </button>

            {/* Dropdown Menu */}
            {profileMenuOpen && (
              <div className="student-profile-dropdown">
                <Link
                  to="/my-profile"
                  className="student-dropdown-item"
                  onClick={() => setProfileMenuOpen(false)}
                >
                  👤 My Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="student-dropdown-item student-dropdown-item--danger"
                >
                  🚪 Sign out
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            className="student-logout-icon"
            title="Sign out"
          >
            ➔
          </button>
        </div>
      </header>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="student-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="student-body">
        {/* Left Sidebar */}
        <aside className={`student-sidebar ${sidebarOpen ? "open" : ""}`}>
          <nav className="student-nav">
            <NavLink
              to="/my-batches"
              className="student-nav-item"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="student-nav-icon">📖</span>
              <span className="student-nav-text">Courses</span>
              <span className="student-nav-chevron">⌄</span>
            </NavLink>

            <NavLink
              to="/learning/my-certificates"
              className="student-nav-item"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="student-nav-icon">📜</span>
              <span className="student-nav-text">Certificates</span>
              <span className="student-nav-chevron">⌄</span>
            </NavLink>

            <NavLink
              to="/my-sessions"
              className="student-nav-item"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="student-nav-icon">🕒</span>
              <span className="student-nav-text">Active Sessions</span>
              <span className="student-nav-chevron">⌄</span>
            </NavLink>

            <NavLink
              to="/learning/my-finance"
              className="student-nav-item"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="student-nav-icon">🧾</span>
              <span className="student-nav-text">Payments</span>
              <span className="student-nav-chevron">⌄</span>
            </NavLink>

            {/* Placeholder for Discussion Rooms */}
            <div className="student-nav-item" style={{ cursor: "default" }}>
              <span className="student-nav-icon">💬</span>
              <span className="student-nav-text">Discussion Rooms</span>
              <span className="student-nav-chevron">⌄</span>
            </div>

            {/* Placeholder for CIRCLES */}
            <div className="student-nav-item" style={{ cursor: "default" }}>
              <span className="student-nav-icon">🌐</span>
              <span className="student-nav-text">CIRCLES</span>
              <span className="student-nav-chevron">⌄</span>
            </div>

            <div className="student-nav-divider" />

            {/* Placeholder for Cart */}
            <div className="student-nav-item" style={{ cursor: "default" }}>
              <span className="student-nav-icon">🛒</span>
              <span className="student-nav-text">Cart</span>
              <span className="student-nav-chevron">⌄</span>
            </div>
          </nav>

          {/* Bottom Left Corner (Sidebar Footer) */}
          {/* Bottom Left Corner (Sidebar Footer) */}
          <div className="student-sidebar-footer">
            <Link
              to="/my-profile"
              className="student-sidebar-user"
              onClick={() => setSidebarOpen(false)}
              style={{
                textDecoration: "none",
                color: "inherit",
                cursor: "pointer",
              }}
            >
              <Avatar size={44} />
              <div className="student-sidebar-user-info">
                <div className="student-sidebar-name">
                  {user?.first_name} {user?.last_name}
                </div>
                <div className="student-sidebar-email">
                  {user?.email?.split("@")[0]}
                </div>
              </div>
            </Link>
            <button
              onClick={handleLogout}
              className="student-sidebar-logout-icon"
              title="Sign out"
            >
              ↪
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="student-main">{children}</main>
      </div>
    </div>
  );
}
