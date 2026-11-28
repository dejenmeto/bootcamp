import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../services/api.js";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) {
      setVerifying(false);
      setError("No verification token provided");
      return;
    }
    api
      .get(`/email-verification/verify/${encodeURIComponent(token)}`)
      .then(() => setSuccess(true))
      .catch((err) => setError(err.message ?? "Verification failed"))
      .finally(() => setVerifying(false));
  }, [token]);

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <h1>EBMS Bootcamp</h1>
        <p>Verify your email to activate your account.</p>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          {verifying ? (
            <>
              <h2 className="auth-title">Verifying…</h2>
              <p className="auth-subtitle">
                One moment while we verify your email.
              </p>
            </>
          ) : success ? (
            <>
              <h2 className="auth-title">Email verified ✓</h2>
              <p className="auth-subtitle">
                Your account is now active. You can sign in.
              </p>
              <Link
                to="/login"
                className="btn btn-primary btn-block"
                style={{ textDecoration: "none" }}
              >
                Sign in
              </Link>
            </>
          ) : (
            <>
              <h2 className="auth-title">Verification failed</h2>
              <p className="auth-subtitle">{error}</p>
              <p className="auth-subtitle" style={{ fontSize: 12 }}>
                The link may be expired or already used. Sign in and request a
                new verification email if needed.
              </p>
              <Link
                to="/login"
                className="btn btn-primary btn-block"
                style={{ textDecoration: "none" }}
              >
                Go to sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
