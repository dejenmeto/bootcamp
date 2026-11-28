import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { learningService } from "../../services/learning.service.js";
import "./MyCourses.css";

// Helper to format the batch name (e.g., "january-2027" -> "january 2027")
function formatBatchName(rawName) {
  if (!rawName) return "Current Batch";
  return rawName.replace("-", " ");
}

export default function MyCourses() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        // Fetch the student's enrolled batches
        const list = await learningService.myBatches();
        setBatches(list);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="mc-loading">Loading your courses...</div>;

  return (
    <div className="mc-page">
      {/* 1. Header Section */}
      <div className="mc-header">
        <h1 className="mc-title">My Courses</h1>
        <span className="mc-badge">
          Unlock Your Potential, One Course at a Time
        </span>
      </div>

      {error && <div className="mc-error">{error}</div>}

      {/* 2. Course Cards */}
      <div className="mc-list">
        {batches.length === 0 ? (
          <div className="mc-empty">
            You are not enrolled in any courses yet.
          </div>
        ) : (
          batches.map((batch) => (
            <div
              key={batch.id}
              className="mc-card"
              onClick={() => navigate(`/learning/${batch.id}`)}
            >
              {/* Left Side: Graphic */}
              <div className="mc-card-graphic">
                {/* You can replace this with an <img> of your actual program logo */}
                <div className="mc-graphic-placeholder">📚</div>
              </div>

              {/* Right Side: Content */}
              <div className="mc-card-content">
                <h2 className="mc-course-name">{batch.program_name}</h2>

                <p className="mc-course-meta">
                  Class of {formatBatchName(batch.name)}
                </p>

                <div className="mc-card-badges">
                  <span className="mc-status-badge">Inactive</span>
                  <span className="mc-duration-badge">
                    {batch.duration_weeks
                      ? `${batch.duration_weeks} Weeks`
                      : "6 Months"}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
