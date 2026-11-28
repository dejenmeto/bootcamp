import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import NotificationBell from "./NotificationBell.jsx";
import "./AppLayout.css";

const NAV_LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/my-batches", label: "My learning" },
  { to: "/my-sessions", label: "My schedule" },
  { to: "/learning/my-finance", label: "My finance" },
  { to: "/learning/my-certificates", label: "My certificates" },
  { to: "/my-leave", label: "My leave" }, // ← NEW
  {
    to: "/programs",
    label: "Programs",
    roles: ["super_admin", "instructor", "mentor"],
  },
  {
    to: "/curriculum",
    label: "Curriculum",
    roles: ["super_admin", "instructor"],
  },
  { to: "/batches", label: "Batches", roles: ["super_admin", "instructor"] },
  { to: "/projects", label: "Projects", roles: ["super_admin", "instructor"] },
  { to: "/admissions", label: "Admissions", roles: ["super_admin"] },
  { to: "/finance", label: "Finance", roles: ["super_admin", "accountant"] },
  { to: "/certificates", label: "Certificates", roles: ["super_admin"] },
  { to: "/hr/departments", label: "HR", roles: ["super_admin", "hr"] },
  { to: "/admin/notifications", label: "Broadcast", roles: ["super_admin"] },
  { to: "/admin/audit", label: "Audit", roles: ["super_admin"] },
  { to: "/users", label: "Users", roles: ["super_admin"] },
  { to: "/roles", label: "Roles", roles: ["super_admin"] },
  { to: "/profile", label: "Profile" },
];
export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="layout-root">
      <header className="layout-header">
        <div className="layout-header-inner">
          <Link to="/dashboard" className="layout-brand">
            EBMS
          </Link>

          <nav className="layout-nav">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `layout-nav-link${isActive ? " layout-nav-link--active" : ""}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="layout-spacer" />

          <div className="layout-user">
            <NotificationBell />
            <span className="layout-user-email">{user?.email}</span>
            <button
              type="button"
              className="layout-logout"
              onClick={handleLogout}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="layout-main">{children}</main>
    </div>
  );
}
