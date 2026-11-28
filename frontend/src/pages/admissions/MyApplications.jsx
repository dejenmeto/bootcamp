import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { admissionService } from "../../services/admission.service.js";
import "./Admissions.css";

export default function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await admissionService.myApplications();
        setApplications(list);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="myapps-page">
      <div className="myapps-container">
        <header className="myapps-header">
          <h1 className="myapps-title">My applications</h1>
          <p className="myapps-subtitle">
            Track the status of your bootcamp applications.
          </p>
        </header>

        {error && <div className="adm-alert adm-alert--error">{error}</div>}

        {loading ? (
          <div className="myapps-empty">Loading…</div>
        ) : applications.length === 0 ? (
          <div className="myapps-empty">
            You haven't applied to any programs yet.{" "}
            <Link to="/">Browse programs</Link>.
          </div>
        ) : (
          <div className="myapps-list">
            {applications.map((a) => (
              <div key={a.id} className="myapps-card">
                <div className="myapps-card-header">
                  <div>
                    <div className="myapps-program">{a.program_name}</div>
                    <div className="myapps-meta">
                      {a.application_number}
                      {a.submitted_at &&
                        ` · submitted ${new Date(a.submitted_at).toLocaleDateString()}`}
                    </div>
                  </div>
                  <span className={`adm-status adm-status--${a.status}`}>
                    <span className="adm-status-dot" />
                    {a.status.replace("_", " ")}
                  </span>
                </div>
                {a.status === "enrolled" && a.enrolled_batch_name && (
                  <div className="myapps-meta" style={{ marginTop: 8 }}>
                    Enrolled in <strong>{a.enrolled_batch_name}</strong> (
                    {a.enrolled_batch_code})
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
