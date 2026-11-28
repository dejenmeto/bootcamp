import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api.js";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);

    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/register", {
        email: form.email.trim(),
        password: form.password,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
      });
      setSuccess(true);
    } catch (err) {
      if (err.code === "CONFLICT") {
        setError("This email is already registered. Try signing in instead.");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="auth-shell">
        <div className="auth-brand">
          <h1>EBMS Bootcamp</h1>
          <p>One more step — confirm your email to finish signing up.</p>
        </div>

        <div className="auth-panel">
          <div className="auth-card">
            <h2 className="auth-title">Check your email</h2>
            <p className="auth-subtitle">
              We sent a verification link to <strong>{form.email}</strong>.
              Click it to activate your account.
            </p>
            <p className="auth-subtitle" style={{ fontSize: 12 }}>
              Didn't receive it? Check your spam folder. The link expires in 24
              hours.
            </p>

            <div className="auth-footer" style={{ marginTop: 24 }}>
              <Link
                to="/login"
                className="btn btn-primary btn-block"
                style={{ textDecoration: "none" }}
              >
                Go to sign in
              </Link>
              <div style={{ marginTop: 12, fontSize: 12 }}>
                Already verified?{" "}
                <Link to="/login" style={{ color: "var(--color-primary)" }}>
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <h1>EBMS Bootcamp</h1>
        <p>Create your account to start your journey.</p>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h2 className="auth-title">Create account</h2>
          <p className="auth-subtitle">
            Free to register. Apply to programs after signing up.
          </p>

          {error && <div className="form-error">{error}</div>}

          <form onSubmit={submit} noValidate>
            <div
              style={{
                display: "grid",
                gap: 12,
                gridTemplateColumns: "1fr 1fr",
              }}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="firstName">
                  First name
                </label>
                <input
                  id="firstName"
                  className="form-input"
                  type="text"
                  autoComplete="given-name"
                  required
                  value={form.firstName}
                  onChange={(e) => setField("firstName", e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="lastName">
                  Last name
                </label>
                <input
                  id="lastName"
                  className="form-input"
                  type="text"
                  autoComplete="family-name"
                  required
                  value={form.lastName}
                  onChange={(e) => setField("lastName", e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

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
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                className="form-input"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setField("password", e.target.value)}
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
                value={form.confirm}
                onChange={(e) => setField("confirm", e.target.value)}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={loading}
            >
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account?{" "}
            <Link
              to="/login"
              style={{ color: "var(--color-primary)", fontWeight: 500 }}
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
