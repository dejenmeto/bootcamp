import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { learningService } from "../../services/learning.service.js";
import ResourceRenderer from "../content/ResourceRenderer.jsx";
import ChecklistRunner from "../content/ChecklistRunner.jsx";
import "./LessonView.css";

export default function LessonView() {
  const { batchId, lessonId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [checklists, setChecklists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const [lessonData, checklistData] = await Promise.all([
          learningService.getLesson(batchId, lessonId),
          learningService
            .getLessonChecklists(batchId, lessonId)
            .catch(() => []),
        ]);
        if (!alive) return;
        setData(lessonData);
        setChecklists(checklistData ?? []);
      } catch (err) {
        if (alive) setError(err.message ?? "Failed to load lesson");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [batchId, lessonId]);

  async function markComplete() {
    setMarking(true);
    try {
      const result = await learningService.markComplete(batchId, lessonId);
      setData((d) => ({ ...d, progress: result.progress }));
      setTimeout(() => {
        navigate(`/learning/${batchId}`);
      }, 600);
    } catch (err) {
      setError(err.message);
    } finally {
      setMarking(false);
    }
  }

  if (loading) {
    return (
      <div className="lv-page">
        <div className="lv-container">
          <div className="lv-loading">Loading lesson…</div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="lv-page">
        <div className="lv-container">
          <Link to={`/learning/${batchId}`} className="lv-back">
            ← Back to curriculum
          </Link>
          <div className="programs-alert programs-alert--error">{error}</div>
        </div>
      </div>
    );
  }

  const { lesson, resources, progress } = data;
  const status = progress?.status ?? "not_started";
  const isCompleted = status === "completed";

  return (
    <div className="lv-page">
      <div className="lv-container">
        <Link to={`/learning/${batchId}`} className="lv-back">
          ← Back to curriculum
        </Link>

        <div className="lv-breadcrumb">
          {lesson.phase_title} · {lesson.week_title} · {lesson.session_title}
        </div>

        <h1 className="lv-title">{lesson.title}</h1>
        {lesson.description && (
          <p className="lv-subtitle">{lesson.description}</p>
        )}

        {error && (
          <div className="programs-alert programs-alert--error">{error}</div>
        )}

        {/* Lesson content (text) */}
        {lesson.content && <div className="lv-content">{lesson.content}</div>}

        {/* Resources */}
        {resources.length > 0 && (
          <>
            <h2 className="lv-resources-title">Resources</h2>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 12,
                marginBottom: 24,
              }}
            >
              {resources.map((r) => (
                <ResourceRenderer key={r.id} resource={r} />
              ))}
            </div>
          </>
        )}

        {/* Checklists */}
        {checklists.length > 0 && (
          <>
            <h2 className="lv-resources-title">Checklist</h2>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 12,
                marginBottom: 24,
              }}
            >
              {checklists.map((c) => (
                <ChecklistRunner
                  key={c.id}
                  batchId={batchId}
                  checklistId={c.id}
                />
              ))}
            </div>
          </>
        )}

        {/* Actions */}
        <div className="lv-actions">
          <span className={`lv-status-badge lv-status-badge--${status}`}>
            {status === "completed"
              ? "✓ Completed"
              : status === "in_progress"
                ? "In progress"
                : "Not started"}
          </span>
          {!isCompleted && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={markComplete}
              disabled={marking}
            >
              {marking ? "Marking…" : "Mark lesson as complete"}
            </button>
          )}
          {isCompleted && (
            <button
              type="button"
              className="btn"
              style={{
                borderColor: "var(--color-border-strong)",
                background: "var(--color-surface)",
                color: "var(--color-text)",
              }}
              onClick={() => navigate(`/learning/${batchId}`)}
            >
              Back to curriculum
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
