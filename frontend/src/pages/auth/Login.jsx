import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { api } from "../../services/api.js";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState(null);

  async function resendVerification() {
    if (!email.trim()) {
      setResendMsg("Enter your email above first.");
      return;
    }
    setResending(true);
    setResendMsg(null);
    try {
      await api.post("/email-verification/resend-by-email", {
        email: email.trim(),
      });
      setResendMsg("Verification email sent! Check your inbox.");
    } catch (err) {
      setResendMsg(`Failed: ${err.message}`);
    } finally {
      setResending(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);
    setResendMsg(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const suffix =
        err.code === "BAD_GATEWAY"
          ? " (backend not reachable)"
          : err.code === "TIMEOUT"
            ? " (server too slow)"
            : "";
      setError(`${err.message}${suffix}`);
      if (err.code === "EMAIL_NOT_VERIFIED") {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <h1>EBMS Bootcamp</h1>
        <p>
          Learn fullstack development with a live cohort, real projects, and
          mentors who care.
        </p>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h2 className="auth-title">Sign in</h2>
          <p className="auth-subtitle">
            Welcome back. Enter your credentials to continue.
          </p>

          {error && <div className="form-error">{error}</div>}

          {needsVerification && (
            <div
              style={{
                marginBottom: 16,
                padding: 12,
                background: "var(--color-primary-soft)",
                borderRadius: 6,
                fontSize: 13,
              }}
            >
              <div style={{ marginBottom: 8 }}>
                We need to confirm your email first. Click below to resend the
                verification link.
              </div>
              <button
                type="button"
                onClick={resendVerification}
                disabled={resending}
                className="btn"
                style={{
                  borderColor: "var(--color-primary)",
                  background: "transparent",
                  color: "var(--color-primary)",
                }}
              >
                {resending ? "Sending…" : "Resend verification email"}
              </button>
              {resendMsg && (
                <div
                  style={{
                    marginTop: 8,
                    fontSize: 12,
                    color: "var(--color-text)",
                  }}
                >
                  {resendMsg}
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                className="form-input"
                type="email"
                autoComplete="email"
                required
                disabled={submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  marginBottom: 8,
                }}
              >
                <label
                  className="form-label"
                  htmlFor="password"
                  style={{ marginBottom: 0 }}
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  style={{
                    fontSize: 12,
                    color: "var(--color-primary)",
                    textDecoration: "none",
                  }}
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                className="form-input"
                type="password"
                autoComplete="current-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
            >
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="auth-footer">
            <div style={{ marginBottom: 12, fontSize: 13 }}>
              Don't have an account?{" "}
              <Link
                to="/register"
                style={{ color: "var(--color-primary)", fontWeight: 500 }}
              >
                Sign up
              </Link>
            </div>
            <Link to="/" className="auth-footer-link">
              ← Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
