import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api.js";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post("/password-reset/forgot", { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <h1>EBMS Bootcamp</h1>
        <p>Forgot your password? We'll help you get back in.</p>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          {sent ? (
            <>
              <h2 className="auth-title">Check your email</h2>
              <p className="auth-subtitle">
                If an account exists for <strong>{email}</strong>, we've sent a
                password reset link. The link expires in 60 minutes.
              </p>
              <p className="auth-subtitle" style={{ fontSize: 12 }}>
                Didn't receive it? Check your spam folder, or{" "}
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setEmail("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--color-primary)",
                    cursor: "pointer",
                    padding: 0,
                    fontFamily: "inherit",
                    fontSize: "inherit",
                    textDecoration: "underline",
                  }}
                >
                  try a different email
                </button>
                .
              </p>
              <div className="auth-footer">
                <Link to="/login" className="auth-footer-link">
                  ← Back to sign in
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 className="auth-title">Forgot password</h2>
              <p className="auth-subtitle">
                Enter your email and we'll send you a reset link.
              </p>

              {error && <div className="form-error">{error}</div>}

              <form onSubmit={submit}>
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={loading}
                >
                  {loading ? "Sending…" : "Send reset link"}
                </button>
              </form>

              <div className="auth-footer">
                <Link to="/login" className="auth-footer-link">
                  ← Back to sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
