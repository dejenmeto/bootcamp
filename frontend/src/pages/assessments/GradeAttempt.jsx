import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { assessmentService } from "../../services/assessment.service.js";
import "./Assessments.css";

const TYPE_LABELS = {
  single_choice: "Single choice",
  multiple_choice: "Multiple choice",
  true_false: "True / False",
  short_answer: "Short answer",
  essay: "Essay",
  code: "Code",
};

export default function GradeAttempt() {
  const { assessmentId, attemptId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Per-answer grading state
  const [grades, setGrades] = useState({}); // { answerId: { awarded_marks, feedback } }
  const [savingMap, setSavingMap] = useState({});

  async function load() {
    setLoading(true);
    try {
      const d = await assessmentService.getAttemptForGrading(attemptId);
      setData(d);
      const initial = {};
      for (const a of d.answers) {
        initial[a.id] = {
          awarded_marks: a.awarded_marks ?? "",
          feedback: a.feedback ?? "",
        };
      }
      setGrades(initial);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [attemptId]);

  function updateGrade(answerId, field, value) {
    setGrades((g) => ({
      ...g,
      [answerId]: { ...g[answerId], [field]: value },
    }));
  }

  async function saveAnswer(answerId) {
    setSavingMap((m) => ({ ...m, [answerId]: true }));
    setError(null);
    try {
      const awarded = grades[answerId].awarded_marks;
      await assessmentService.gradeAnswer(attemptId, answerId, {
        awarded_marks: awarded === "" ? null : Number(awarded),
        feedback: grades[answerId].feedback || null,
      });
      setSuccess("Answer graded.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingMap((m) => ({ ...m, [answerId]: false }));
    }
  }

  async function finalize() {
    if (!confirm("Finalize grading? The student will see their final score."))
      return;
    try {
      await assessmentService.finalizeGrading(attemptId);
      setSuccess("Grading finalized.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="gr-page">
        <div className="gr-container">
          <div className="sa-empty">Loading…</div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="gr-page">
        <div className="gr-container">
          <Link
            to={`/assessments/${assessmentId}/attempts`}
            className="sa-back"
          >
            ← Back
          </Link>
          <div className="ae-alert ae-alert--error">
            {error ?? "Attempt not found"}
          </div>
        </div>
      </div>
    );
  }

  const { attempt, answers, assessment } = data;
  const ungraded = answers.filter((a) => a.awarded_marks === null).length;
  const canFinalize = ungraded === 0 && attempt.status !== "graded";

  return (
    <div className="gr-page">
      <div className="gr-container">
        <Link to={`/assessments/${assessmentId}/attempts`} className="sa-back">
          ← Back to attempts
        </Link>

        <div className="gr-header">
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
              {assessment.title}
            </h1>
            <div
              style={{
                fontSize: 13,
                color: "var(--color-text-muted)",
                marginTop: 4,
              }}
            >
              Attempt #{attempt.attempt_number} · Total {assessment.total_marks}{" "}
              marks · Pass {assessment.pass_mark}
            </div>
            <div style={{ fontSize: 13, marginTop: 4 }}>
              Status: <strong>{attempt.status}</strong>
              {attempt.score !== null &&
                ` · Score: ${attempt.score} / ${assessment.total_marks}`}
              {attempt.passed !== null &&
                ` · ${attempt.passed ? "Passed" : "Failed"}`}
            </div>
            {ungraded > 0 && (
              <div style={{ fontSize: 12, color: "#92400e", marginTop: 6 }}>
                ⚠ {ungraded} answer(s) not graded yet
              </div>
            )}
          </div>
          <div>
            {canFinalize && (
              <button type="button" className="gr-save-btn" onClick={finalize}>
                Finalize grading
              </button>
            )}
          </div>
        </div>

        {error && <div className="ae-alert ae-alert--error">{error}</div>}
        {success && <div className="ae-alert ae-alert--success">{success}</div>}

        {answers.map((a, idx) => {
          const isAuto = a.feedback === "Auto-graded";
          const selectedText = a.selected_option_ids?.length
            ? a.selected_option_ids
                .map((id) => {
                  const q = assessment.questions.find(
                    (qq) => qq.id === a.question_id,
                  );
                  const opt = q?.options?.find((o) => o.id === id);
                  return opt ? opt.option_text : id;
                })
                .join(", ")
            : null;
          const responseText = a.answer_text || selectedText || "(no answer)";

          return (
            <div key={a.id} className="gr-answer">
              <div className="gr-answer-header">
                <div>
                  <span className="gr-answer-number">Q{a.sequence_number}</span>
                  <span
                    style={{
                      fontSize: 12,
                      color: "var(--color-text-muted)",
                      marginLeft: 8,
                    }}
                  >
                    {TYPE_LABELS[a.question_type] ?? a.question_type}
                  </span>
                  {isAuto && <span className="gr-auto-badge">auto-graded</span>}
                </div>
                <div className="gr-answer-marks">Max {a.marks} marks</div>
              </div>

              <div className="gr-question">{a.question_text}</div>

              <div
                className={`gr-response${!responseText || responseText === "(no answer)" ? " gr-response--empty" : ""}`}
              >
                {responseText || "(no answer)"}
              </div>

              <div className="gr-grade-row">
                <div className="gr-grade-field">
                  <label>Marks</label>
                  <input
                    type="number"
                    className="gr-grade-input"
                    min="0"
                    max={a.marks}
                    step="0.5"
                    value={grades[a.id]?.awarded_marks ?? ""}
                    onChange={(e) =>
                      updateGrade(a.id, "awarded_marks", e.target.value)
                    }
                  />
                </div>
                <div className="gr-grade-field" style={{ flex: 1 }}>
                  <label>Feedback</label>
                  <textarea
                    className="gr-feedback"
                    rows={2}
                    value={grades[a.id]?.feedback ?? ""}
                    onChange={(e) =>
                      updateGrade(a.id, "feedback", e.target.value)
                    }
                    placeholder="Optional feedback for the student…"
                  />
                </div>
                <button
                  type="button"
                  className="gr-save-btn"
                  onClick={() => saveAnswer(a.id)}
                  disabled={savingMap[a.id]}
                >
                  {savingMap[a.id] ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          );
        })}

        {canFinalize && (
          <div className="gr-final-actions">
            <button type="button" className="ta-submit-btn" onClick={finalize}>
              Finalize grading
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
