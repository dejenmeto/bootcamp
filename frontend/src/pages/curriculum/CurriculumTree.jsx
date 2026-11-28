import { useState } from "react";
import { Link } from "react-router-dom";

// 1. EXPLICIT IMPORTS (Make sure these files exist in frontend/src/assets/phases/)
import phase1Img from "../../assets/phases/phase1.png";
import phase2Img from "../../assets/phases/phase2.png";
import phase3Img from "../../assets/phases/phase3.png";
import phase4Img from "../../assets/phases/phase4.png";
import phase5Img from "../../assets/phases/phase5.png";
import defaultImg from "../../assets/phases/default.png";

// 2. THE HELPER FUNCTION
function getPhaseIcon(sequenceNumber) {
  const iconMap = {
    1: phase1Img,
    2: phase2Img,
    3: phase3Img,
    4: phase4Img,
    5: phase5Img,
  };
  return iconMap[sequenceNumber] || defaultImg;
}

export default function CurriculumTree({ tree, locked, onAction }) {
  if (!tree || !tree.phases || tree.phases.length === 0) {
    return (
      <div className="curriculum-tree-empty">
        No phases yet. {!locked && 'Use "Add phase" above to start.'}
      </div>
    );
  }

  return (
    <div className="curriculum-tree">
      {tree.phases.map((phase) => (
        <PhaseNode
          key={phase.id}
          phase={phase}
          locked={locked}
          onAction={onAction}
        />
      ))}
    </div>
  );
}

function PhaseNode({ phase, locked, onAction }) {
  const [open, setOpen] = useState(true);
  const childCount = phase.weeks?.length ?? 0;

  return (
    <div className="ct-node">
      <div className="ct-row ct-row--phase" onClick={() => setOpen((v) => !v)}>
        {/* 1. THE DYNAMIC ICON (No caret) */}
        <div className="ct-phase-icon-wrapper">
          <img
            src={getPhaseIcon(phase.sequence_number)}
            alt={phase.title}
            className="ct-phase-image"
          />
        </div>

        {/* 2. Text Details */}
        <span className="ct-seq">{phase.sequence_number}.</span>
        <span className="ct-label">{phase.title}</span>
        <span className="ct-meta">
          {childCount} week{childCount === 1 ? "" : "s"}
        </span>

        {/* 3. Chevron on the right (instead of left) */}
        <span
          className={`ct-caret ${open ? "ct-caret--open" : ""}`}
          style={{ marginLeft: "auto", marginRight: "8px" }}
        >
          ▶
        </span>

        {!locked && (
          <div className="ct-actions" onClick={(e) => e.stopPropagation()}>
            <button
              className="ct-btn ct-btn--add"
              onClick={() =>
                onAction("add", { type: "week", parentId: phase.id })
              }
            >
              + Week
            </button>
            <button
              className="ct-btn"
              onClick={() =>
                onAction("edit", {
                  type: "phase",
                  parentId: phase.curriculum_version_id,
                  node: phase,
                })
              }
            >
              Edit
            </button>
            <button
              className="ct-btn ct-btn--danger"
              onClick={() =>
                onAction("delete", {
                  type: "phase",
                  parentId: phase.curriculum_version_id,
                  node: phase,
                })
              }
            >
              Delete
            </button>
          </div>
        )}
      </div>
      {open && (
        <div className="ct-children">
          {phase.weeks?.map((week) => (
            <WeekNode
              key={week.id}
              week={week}
              locked={locked}
              onAction={onAction}
            />
          ))}
          {!locked && (
            <div
              className="ct-row ct-row--week"
              style={{ paddingLeft: "calc(var(--space-4) + 16px)" }}
            >
              <button
                className="ct-btn ct-btn--add"
                onClick={() =>
                  onAction("add", { type: "week", parentId: phase.id })
                }
              >
                + Add week to {phase.title}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function WeekNode({ week, locked, onAction }) {
  const [open, setOpen] = useState(false);
  const childCount = week.sessions?.length ?? 0;

  return (
    <div className="ct-node">
      <div className="ct-row ct-row--week" onClick={() => setOpen((v) => !v)}>
        <span className={`ct-caret ${open ? "ct-caret--open" : ""}`}>▶</span>
        <span className="ct-seq">{week.sequence_number}.</span>
        <span className="ct-label">{week.title}</span>
        <span className="ct-meta">
          {childCount} session{childCount === 1 ? "" : "s"}
        </span>
        {!locked && (
          <div className="ct-actions" onClick={(e) => e.stopPropagation()}>
            <button
              className="ct-btn ct-btn--add"
              onClick={() =>
                onAction("add", { type: "session", parentId: week.id })
              }
            >
              + Session
            </button>
            <button
              className="ct-btn"
              onClick={() =>
                onAction("edit", {
                  type: "week",
                  parentId: week.phase_id,
                  node: week,
                })
              }
            >
              Edit
            </button>
            <button
              className="ct-btn ct-btn--danger"
              onClick={() =>
                onAction("delete", {
                  type: "week",
                  parentId: week.phase_id,
                  node: week,
                })
              }
            >
              Delete
            </button>
          </div>
        )}
      </div>
      {open && (
        <div className="ct-children">
          {week.sessions?.map((session) => (
            <SessionNode
              key={session.id}
              session={session}
              locked={locked}
              onAction={onAction}
            />
          ))}
          {!locked && (
            <div
              className="ct-row ct-row--session"
              style={{ paddingLeft: "calc(var(--space-4) + 40px)" }}
            >
              <button
                className="ct-btn ct-btn--add"
                onClick={() =>
                  onAction("add", { type: "session", parentId: week.id })
                }
              >
                + Add session
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SessionNode({ session, locked, onAction }) {
  const [open, setOpen] = useState(false);
  const childCount = session.lessons?.length ?? 0;

  return (
    <div className="ct-node">
      <div
        className="ct-row ct-row--session"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={`ct-caret ${open ? "ct-caret--open" : ""}`}>▶</span>
        <span className="ct-seq">{session.sequence_number}.</span>
        <span className="ct-label">{session.title}</span>
        <span className="ct-meta">
          {session.delivery_type?.replace("_", " ") ?? ""}
          {" · "}
          {childCount} lesson{childCount === 1 ? "" : "s"}
        </span>
        {!locked && (
          <div className="ct-actions" onClick={(e) => e.stopPropagation()}>
            <button
              className="ct-btn ct-btn--add"
              onClick={() =>
                onAction("add", { type: "lesson", parentId: session.id })
              }
            >
              + Lesson
            </button>
            <button
              className="ct-btn"
              onClick={() =>
                onAction("edit", {
                  type: "session",
                  parentId: session.week_id,
                  node: session,
                })
              }
            >
              Edit
            </button>
            <button
              className="ct-btn ct-btn--danger"
              onClick={() =>
                onAction("delete", {
                  type: "session",
                  parentId: session.week_id,
                  node: session,
                })
              }
            >
              Delete
            </button>
          </div>
        )}
      </div>
      {open && (
        <div className="ct-children">
          {session.lessons?.map((lesson) => (
            <LessonNode
              key={lesson.id}
              lesson={lesson}
              session={session}
              locked={locked}
              onAction={onAction}
            />
          ))}
          {!locked && (
            <div
              className="ct-row ct-row--lesson"
              style={{ paddingLeft: "calc(var(--space-4) + 64px)" }}
            >
              <button
                className="ct-btn ct-btn--add"
                onClick={() =>
                  onAction("add", { type: "lesson", parentId: session.id })
                }
              >
                + Add lesson
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LessonNode({ lesson, session, locked, onAction }) {
  return (
    <div className="ct-node">
      <div className="ct-row ct-row--lesson">
        <span className="ct-caret ct-caret--hidden"> ▶</span>
        <span className="ct-seq">{lesson.sequence_number}.</span>
        <span className="ct-label">
          {lesson.title}
          {!lesson.is_required && " (optional)"}
        </span>
        {!locked && (
          <div className="ct-actions">
            <button
              className="ct-btn"
              onClick={() =>
                onAction("edit", {
                  type: "lesson",
                  parentId: session.id,
                  node: lesson,
                })
              }
            >
              Edit
            </button>
            <button
              className="ct-btn ct-btn--danger"
              onClick={() =>
                onAction("delete", {
                  type: "lesson",
                  parentId: session.id,
                  node: lesson,
                })
              }
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
