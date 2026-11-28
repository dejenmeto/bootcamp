import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../services/api.js";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [validating, setValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setValidating(false);
      setTokenValid(false);
      return;
    }
    api
      .get(`/password-reset/validate/${encodeURIComponent(token)}`)
      .then(() => {
        setTokenValid(true);
      })
      .catch(() => {
        setTokenValid(false);
      })
      .finally(() => setValidating(false));
  }, [token]);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      await api.post("/password-reset/reset", { token, password });
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (validating) {
    return (
      <div className="auth-shell">
        <div className="auth-brand">
          <h1>EBMS Bootcamp</h1>
          <p>Verifying reset link…</p>
        </div>
        <div className="auth-panel">
          <div className="auth-card">
            <p
              style={{ textAlign: "center", color: "var(--color-text-muted)" }}
            >
              Validating…
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <h1>EBMS Bootcamp</h1>
        <p>Set a new password for your account.</p>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          {success ? (
            <>
              <h2 className="auth-title">Password updated ✓</h2>
              <p className="auth-subtitle">
                Your password has been changed. Redirecting to sign in…
              </p>
              <Link
                to="/login"
                className="btn btn-primary btn-block"
                style={{ textDecoration: "none" }}
              >
                Go to sign in
              </Link>
            </>
          ) : !tokenValid ? (
            <>
              <h2 className="auth-title">Invalid reset link</h2>
              <p className="auth-subtitle">
                This password reset link is invalid or has expired. Links are
                valid for 60 minutes.
              </p>
              <Link
                to="/forgot-password"
                className="btn btn-primary btn-block"
                style={{ textDecoration: "none" }}
              >
                Request a new link
              </Link>
              <div className="auth-footer">
                <Link to="/login" className="auth-footer-link">
                  ← Back to sign in
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 className="auth-title">Set new password</h2>
              <p className="auth-subtitle">
                Choose a strong password for your account.
              </p>

              {error && <div className="form-error">{error}</div>}

              <form onSubmit={submit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="password">
                    New password
                  </label>
                  <input
                    id="password"
                    className="form-input"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--color-text-muted)",
                      marginTop: 4,
                    }}
                  >
                    Minimum 8 characters
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="confirm">
                    Confirm password
                  </label>
                  <input
                    id="confirm"
                    className="form-input"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    disabled={loading}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={loading}
                >
                  {loading ? "Updating…" : "Update password"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
