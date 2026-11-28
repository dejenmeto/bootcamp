import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { learningService } from "../../services/learning.service.js";
import LearningProgressBar from "./LearningProgressBar.jsx";
import StudentAssessments from "../assessments/StudentAssessments.jsx";
import "./BatchLearning.css";

export default function BatchLearning() {
  const { batchId } = useParams();
  const [data, setData] = useState(null); // batch + enrollment + overview
  const [curriculum, setCurriculum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [detail, tree] = await Promise.all([
          learningService.getBatchDetail(batchId),
          learningService.getCurriculum(batchId),
        ]);
        if (!alive) return;
        setData(detail);
        setCurriculum(tree);
      } catch (err) {
        if (alive) setError(err.message ?? "Failed to load curriculum");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [batchId]);

  if (loading) {
    return (
      <div className="bl-page">
        <div className="bl-container">
          <div className="bl-tree-empty">Loading your curriculum…</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bl-page">
        <div className="bl-container">
          <Link to="/my-batches" className="bl-back">
            ← Back to my batches
          </Link>
          <div className="programs-alert programs-alert--error">{error}</div>
        </div>
      </div>
    );
  }

  const { batch, overview } = data;
  const completionPct =
    overview.total_required_lessons === 0
      ? 0
      : Math.round(
          (overview.completed_lessons / overview.total_required_lessons) * 100,
        );

  return (
    <div className="bl-page">
      <div className="bl-container">
        <Link to="/my-batches" className="bl-back">
          ← Back to my batches
        </Link>

        <header className="bl-header">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h1 className="bl-title">{batch.name}</h1>
              <p className="bl-subtitle">
                {batch.program_name} · v{batch.curriculum_version_number} ·{" "}
                {batch.curriculum_title}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link
                to={`/learning/${batchId}/progress`}
                className="btn"
                style={{
                  textDecoration: "none",
                  borderColor: "var(--color-border-strong)",
                  background: "var(--color-surface)",
                  color: "var(--color-text)",
                }}
              >
                My progress
              </Link>
              <Link
                to={`/learning/${batchId}/assessments`}
                className="btn btn-primary"
                style={{ textDecoration: "none" }}
              >
                Assessments →
              </Link>
              <Link
                to={`/learning/${batchId}/projects`}
                className="btn"
                style={{
                  textDecoration: "none",
                  borderColor: "var(--color-border-strong)",
                  background: "var(--color-surface)",
                  color: "var(--color-text)",
                }}
              >
                Projects
              </Link>
            </div>
          </div>
        </header>

        <div className="bl-summary">
          <div className="bl-summary-card">
            <div className="bl-summary-label">Lessons completed</div>
            <div className="bl-summary-value">
              {overview.completed_lessons}
              <small> / {overview.total_required_lessons}</small>
            </div>
          </div>
          <div className="bl-summary-card">
            <div className="bl-summary-label">Phases completed</div>
            <div className="bl-summary-value">
              {overview.completed_phases}
              <small> / {curriculum.phases.length}</small>
            </div>
          </div>
          <div className="bl-summary-card">
            <div className="bl-summary-label">Overall progress</div>
            <div style={{ marginTop: 8 }}>
              <LearningProgressBar
                percent={completionPct}
                height={8}
                showLabel
              />
            </div>
          </div>
        </div>

        {curriculum.phases.length === 0 ? (
          <div className="bl-tree-empty">
            This batch's curriculum has no phases yet.
          </div>
        ) : (
          <div className="bl-tree">
            {curriculum.phases.map((phase) => (
              <PhaseNode key={phase.id} phase={phase} batchId={batchId} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PhaseNode({ phase, batchId }) {
  const [open, setOpen] = useState(true);
  const requiredLessons = phase.weeks.flatMap((w) =>
    w.sessions.flatMap((s) => s.lessons.filter((l) => l.is_required)),
  );
  const completed = requiredLessons.filter(
    (l) => l.progress.status === "completed",
  ).length;
  const pct =
    requiredLessons.length === 0
      ? 0
      : Math.round((completed / requiredLessons.length) * 100);

  return (
    <div className="bl-node">
      <div className="bl-row bl-row--phase" onClick={() => setOpen((v) => !v)}>
        <span className={`bl-caret ${open ? "bl-caret--open" : ""}`}>▶</span>
        <span className="bl-seq">{phase.sequence_number}.</span>
        <span className="bl-label">{phase.title}</span>
        <div className="bl-phase-progress">
          <LearningProgressBar percent={pct} height={4} showLabel />
        </div>
      </div>
      {open && (
        <div>
          {phase.weeks.length === 0 ? (
            <div
              className="bl-row bl-row--week"
              style={{ color: "var(--color-text-muted)" }}
            >
              <span className="bl-caret bl-caret--hidden">▶</span>
              No weeks yet
            </div>
          ) : (
            phase.weeks.map((week) => (
              <WeekNode key={week.id} week={week} batchId={batchId} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function WeekNode({ week, batchId }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bl-node">
      <div className="bl-row bl-row--week" onClick={() => setOpen((v) => !v)}>
        <span className={`bl-caret ${open ? "bl-caret--open" : ""}`}>▶</span>
        <span className="bl-seq">{week.sequence_number}.</span>
        <span className="bl-label">{week.title}</span>
        <span className="bl-meta">
          {week.sessions.length} session{week.sessions.length === 1 ? "" : "s"}
        </span>
      </div>
      {open && (
        <div>
          {week.sessions.map((session) => (
            <SessionNode key={session.id} session={session} batchId={batchId} />
          ))}
        </div>
      )}
    </div>
  );
}

function SessionNode({ session, batchId }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bl-node">
      <div
        className="bl-row bl-row--session"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={`bl-caret ${open ? "bl-caret--open" : ""}`}>▶</span>
        <span className="bl-seq">{session.sequence_number}.</span>
        <span className="bl-label">{session.title}</span>
        <span className="bl-meta">
          {session.delivery_type?.replace("_", " ")} · {session.lessons.length}{" "}
          lesson{session.lessons.length === 1 ? "" : "s"}
        </span>
      </div>
      {open && (
        <div>
          {session.lessons.map((lesson) => (
            <LessonRow key={lesson.id} lesson={lesson} batchId={batchId} />
          ))}
        </div>
      )}
    </div>
  );
}

function LessonRow({ lesson, batchId }) {
  const status = lesson.progress?.status ?? "not_started";
  return (
    <Link
      to={`/learning/${batchId}/lessons/${lesson.id}`}
      className="bl-row bl-row--lesson"
    >
      <span className="bl-caret bl-caret--hidden">▶</span>
      <span className="bl-seq">{lesson.sequence_number}.</span>
      <span className="bl-label">
        {lesson.title}
        {!lesson.is_required && <span className="bl-optional">optional</span>}
      </span>
      <span className={`bl-lesson-status bl-lesson-status--${status}`}>
        {status === "completed"
          ? "✓ done"
          : status === "in_progress"
            ? "in progress"
            : "start"}
      </span>
    </Link>
  );
}
