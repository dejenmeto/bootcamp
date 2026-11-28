import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";
import StudentLayout from "../components/layout/StudentLayout.jsx";
import TopNavLayout from "../components/layout/TopNavLayout.jsx";

export default function ProtectedRoute({ roles }) {
  const { user, roles: userRoles, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  if (roles?.length && !roles.some((r) => userRoles.includes(r))) {
    return <Navigate to="/dashboard" replace />;
  }

  // Determine which layout to use
  const isStudent =
    userRoles.includes("student") &&
    !userRoles.some((r) =>
      ["super_admin", "instructor", "mentor", "accountant", "hr"].includes(r),
    );

  const Layout = isStudent ? StudentLayout : TopNavLayout;

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
