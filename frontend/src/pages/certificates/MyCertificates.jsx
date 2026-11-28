import { useEffect, useState } from "react";
import { certificateService } from "../../services/certificate.service.js";
import "./Certificates.css";

export default function MyCertificates() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    certificateService
      .listMine()
      .then(setCertificates)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="cert-page">
      <div className="cert-container">
        <header className="cert-header">
          <div>
            <h1 className="cert-title">My certificates</h1>
            <p className="cert-subtitle">
              Certificates you've earned by completing programs.
            </p>
          </div>
        </header>

        {error && <div className="cert-alert cert-alert--error">{error}</div>}

        {loading ? (
          <div className="cert-empty">Loading…</div>
        ) : certificates.length === 0 ? (
          <div className="cert-empty">
            <h3>No certificates yet</h3>
            <p>Complete all phases of a program to earn your certificate.</p>
          </div>
        ) : (
          <div className="cert-grid">
            {certificates.map((c) => (
              <div key={c.id} className="cert-card">
                <div className="cert-card-header">
                  <div>
                    <h3 className="cert-card-title">{c.program_name}</h3>
                    <div className="cert-card-meta">{c.certificate_number}</div>
                  </div>
                  <span className={`cert-status cert-status--${c.status}`}>
                    {c.status}
                  </span>
                </div>

                <div className="cert-card-info">
                  <div>
                    Issued{" "}
                    {new Date(c.issued_at).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--color-text-muted)",
                      marginTop: 4,
                    }}
                  >
                    Verify code:{" "}
                    <span style={{ fontFamily: "ui-monospace" }}>
                      {c.verification_code}
                    </span>
                  </div>
                </div>

                <div className="cert-card-actions">
                  <button
                    type="button"
                    className="cert-btn cert-btn--primary"
                    onClick={async () => {
                      try {
                        await certificateService.downloadPdf(c.id);
                      } catch (err) {
                        alert(err.message);
                      }
                    }}
                  >
                    Download PDF
                  </button>
                  <a
                    href={`/verify/${c.verification_code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cert-btn"
                  >
                    Public verify
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
