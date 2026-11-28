import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { certificateService } from "../../services/certificate.service.js";
import "./Certificates.css";

export default function VerifyCertificate() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState(code ?? "");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(!!code);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!code) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    certificateService
      .verify(code)
      .then((data) => setResult(data))
      .catch((err) => {
        setError(err.message);
        setResult(null);
      })
      .finally(() => setLoading(false));
  }, [code]);

  function search(e) {
    e.preventDefault();
    if (!searchInput.trim()) return;
    navigate(`/verify/${encodeURIComponent(searchInput.trim())}`);
  }

  return (
    <div className="verify-page">
      <div className="verify-container">
        <div className="verify-brand">
          <h1>Certificate Verification</h1>
          <p>Enter a certificate code to verify its authenticity.</p>
        </div>

        <div className="verify-card">
          {loading && (
            <div style={{ textAlign: "center", padding: 40 }}>Verifying…</div>
          )}

          {!loading && !result && !error && (
            <form onSubmit={search} style={{ textAlign: "center" }}>
              <p
                style={{
                  marginBottom: 20,
                  color: "var(--color-text-muted)",
                  fontSize: 14,
                }}
              >
                No certificate code provided. Enter one to verify.
              </p>
              <input
                className="verify-search-input"
                placeholder="e.g. A1B2C3D4-E5F6G7H8"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                autoFocus
              />
              <button type="submit" className="verify-search-btn">
                Verify certificate
              </button>
            </form>
          )}

          {!loading && error && (
            <div className="verify-error">
              <div className="verify-error-icon">❌</div>
              <h2>Certificate not found</h2>
              <p>{error}</p>
              <form onSubmit={search} style={{ marginTop: 24 }}>
                <input
                  className="verify-search-input"
                  placeholder="Try another code"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button type="submit" className="verify-search-btn">
                  Verify
                </button>
              </form>
            </div>
          )}

          {!loading && result && (
            <>
              <div style={{ textAlign: "center" }}>
                <div className="verify-icon">
                  {result.status === "issued" ? "✅" : "⚠️"}
                </div>
                <div
                  className={`verify-status verify-status--${result.status}`}
                >
                  {result.status === "issued"
                    ? "Valid Certificate"
                    : result.status}
                </div>
              </div>

              <div className="verify-field">
                <div className="verify-field-label">Awarded to</div>
                <div className="verify-field-value verify-field-value--big">
                  {result.student_name}
                </div>
              </div>

              <div className="verify-field">
                <div className="verify-field-label">Program completed</div>
                <div className="verify-field-value">{result.program_name}</div>
              </div>

              <div className="verify-field">
                <div className="verify-field-label">Certificate number</div>
                <div
                  className="verify-field-value"
                  style={{ fontFamily: "ui-monospace" }}
                >
                  {result.certificate_number}
                </div>
              </div>

              <div className="verify-field">
                <div className="verify-field-label">Date issued</div>
                <div className="verify-field-value">
                  {new Date(result.issued_at).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>
              </div>

              {result.status === "revoked" && (
                <div
                  style={{
                    padding: 12,
                    background: "var(--color-danger-soft)",
                    color: "var(--color-danger)",
                    borderRadius: 6,
                    fontSize: 13,
                    marginTop: 12,
                  }}
                >
                  ⚠ This certificate has been revoked
                  {result.revoked_at &&
                    ` on ${new Date(result.revoked_at).toLocaleDateString()}`}
                  .
                </div>
              )}
            </>
          )}
        </div>

        <div className="verify-footer">
          Verification provided by EBMS Bootcamp
        </div>
      </div>
    </div>
  );
}
