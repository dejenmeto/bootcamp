import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import "./Dashboard.css";

export default function Dashboard() {
  const { user, roles, permissions, hasRole } = useAuth();

  const isStudent = hasRole("student");
  const isAdmin =
    hasRole("super_admin") || hasRole("instructor") || hasRole("mentor");

  return (
    <div className="dashboard-page">
      <div className="container">
        <div className="dashboard-card">
          <h1 className="dashboard-title">
            Welcome, {user?.first_name ?? user?.email}
          </h1>
          <p className="dashboard-meta">
            Signed in as <strong>{user?.email}</strong>
          </p>
          <p className="dashboard-meta">
            Roles: {roles.length ? roles.join(", ") : "—"}
          </p>
          <p className="dashboard-meta">Permissions: {permissions.length}</p>

          <div
            className="dashboard-actions"
            style={{
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 12,
            }}
          >
            {isStudent && (
              <Link to="/my-batches" className="btn btn-primary">
                My learning →
              </Link>
            )}

            {isAdmin && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Link to="/programs" className="btn btn-primary">
                  Programs
                </Link>
                <Link
                  to="/curriculum"
                  className="btn"
                  style={{
                    borderColor: "var(--color-border-strong)",
                    background: "var(--color-surface)",
                    color: "var(--color-text)",
                  }}
                >
                  Curriculum
                </Link>
                <Link
                  to="/batches"
                  className="btn"
                  style={{
                    borderColor: "var(--color-border-strong)",
                    background: "var(--color-surface)",
                    color: "var(--color-text)",
                  }}
                >
                  Batches
                </Link>
                <Link
                  to="/admissions"
                  className="btn"
                  style={{
                    borderColor: "var(--color-border-strong)",
                    background: "var(--color-surface)",
                    color: "var(--color-text)",
                  }}
                >
                  Admissions
                </Link>
              </div>
            )}

            {!isStudent && !isAdmin && (
              <Link to="/profile" className="btn btn-primary">
                View my profile
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
