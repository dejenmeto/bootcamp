import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { learningService } from "../../services/learning.service.js";
import LearningProgressBar from "./LearningProgressBar.jsx";
import "./MyBatches.css";

export default function MyBatches() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await learningService.myBatches();
        setBatches(list);
      } catch (err) {
        setError(err.message ?? "Failed to load batches");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="myb-page">
      <div className="myb-container">
        <header className="myb-header">
          <h1 className="myb-title">My learning</h1>
          <p className="myb-subtitle">
            Batches you're enrolled in. Click a batch to open its curriculum.
          </p>
        </header>

        {error && (
          <div className="programs-alert programs-alert--error">{error}</div>
        )}

        {loading ? (
          <div className="myb-empty">Loading your batches…</div>
        ) : batches.length === 0 ? (
          <div className="myb-empty">
            <h3>You're not enrolled in any batch yet</h3>
            <p>
              Once you're accepted into a bootcamp, your batches will appear
              here.
            </p>
            <Link to="/" className="btn btn-primary">
              Browse programs
            </Link>
          </div>
        ) : (
          <div className="myb-grid">
            {batches.map((b) => (
              <Link key={b.id} to={`/learning/${b.id}`} className="myb-card">
                <div className="myb-card-header">
                  <div>
                    <h3 className="myb-card-name">{b.name}</h3>
                    <div className="myb-card-code">{b.batch_code}</div>
                  </div>
                  <span className="myb-card-badge">{b.status}</span>
                </div>

                <div className="myb-card-meta">
                  <strong>{b.program_name}</strong> · v
                  {b.curriculum_version_number} · {b.curriculum_title}
                </div>
                <div className="myb-card-meta">
                  Enrolled {new Date(b.enrolled_at).toLocaleDateString()}
                </div>

                <div className="myb-card-progress">
                  <div className="myb-card-progress-label">
                    <span>Progress</span>
                    <span>Open curriculum →</span>
                  </div>
                  <LearningProgressBar percent={0} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
