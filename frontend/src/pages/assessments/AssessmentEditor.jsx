import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { assessmentService } from "../../services/assessment.service.js";
import QuestionEditorModal from "./QuestionEditorModal.jsx";
import AssessmentEditModal from "./AssessmentEditModal.jsx";
import AssignToBatchesModal from "./AssignToBatchesModal.jsx";
import "../programs/ProgramModal.css";
import "./Assessments.css";

const TYPE_LABELS = {
  exam: "Exam",
  quiz: "Quiz",
  assignment: "Assignment",
  practical: "Practical",
  project: "Project",
};

const QUESTION_TYPE_LABELS = {
  single_choice: "single choice",
  multiple_choice: "multiple choice",
  true_false: "true/false",
  short_answer: "short answer",
  essay: "essay",
  code: "code",
};

export default function AssessmentEditor() {
  const { assessmentId } = useParams();
  const navigate = useNavigate();

  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [editingQuestion, setEditingQuestion] = useState(null);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [showEditAssessment, setShowEditAssessment] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const a = await assessmentService.getById(assessmentId);
      setAssessment(a);
    } catch (err) {
      setError(err.message ?? "Failed to load assessment");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessmentId]);

  async function publish() {
    if (
      !confirm(
        "Publish this assessment? It becomes immutable and assignable to batches.",
      )
    )
      return;
    try {
      await assessmentService.publish(assessmentId);
      setSuccess("Assessment published.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function closeAssessment() {
    if (!confirm("Close this assessment? Students cannot start new attempts."))
      return;
    try {
      await assessmentService.close(assessmentId);
      setSuccess("Assessment closed.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteAssessment() {
    if (!confirm("Delete this assessment? This cannot be undone.")) return;
    try {
      await assessmentService.delete(assessmentId);
      navigate("/curriculum");
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteQuestion(question) {
    if (!confirm("Delete this question?")) return;
    try {
      await assessmentService.deleteQuestion(assessmentId, question.id);
      setSuccess("Question deleted.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="ae-page">
        <div className="ae-container">
          <div className="ae-empty">Loading assessment…</div>
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="ae-page">
        <div className="ae-container">
          <Link to="/curriculum" className="ae-back">
            ← Back
          </Link>
          <div className="ae-alert ae-alert--error">
            {error ?? "Assessment not found"}
          </div>
        </div>
      </div>
    );
  }

  const locked =
    assessment.status === "published" || assessment.status === "closed";
  const totalQ = assessment.questions.length;
  const totalMarks = assessment.questions.reduce(
    (s, q) => s + Number(q.marks),
    0,
  );

  return (
    <div className="ae-page">
      <div className="ae-container">
        <Link to="/curriculum" className="ae-back">
          ← Back to curriculum
        </Link>

        <header className="ae-header">
          <div>
            <h1 className="ae-title">{assessment.title}</h1>
            <p className="ae-subtitle">
              {TYPE_LABELS[assessment.assessment_type] ??
                assessment.assessment_type}{" "}
              · Total marks {assessment.total_marks} · Pass at{" "}
              {assessment.pass_mark}
              {assessment.duration_minutes
                ? ` · ${assessment.duration_minutes} min`
                : ""}
              {assessment.max_attempts
                ? ` · ${assessment.max_attempts} attempts`
                : " · unlimited attempts"}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {assessment.status === "draft" && (
              <>
                <button
                  type="button"
                  className="ae-btn"
                  onClick={() => setShowEditAssessment(true)}
                >
                  Edit details
                </button>
                <button
                  type="button"
                  className="ae-btn ae-btn--primary"
                  onClick={publish}
                  disabled={totalQ === 0}
                >
                  Publish
                </button>
                <button
                  type="button"
                  className="ae-btn ae-btn--danger"
                  onClick={deleteAssessment}
                >
                  Delete
                </button>
              </>
            )}

            {assessment.status === "published" && (
              <>
                <button
                  type="button"
                  className="ae-btn ae-btn--primary"
                  onClick={() => setShowAssignModal(true)}
                >
                  Assign to batches
                </button>
                <Link
                  to={`/assessments/${assessmentId}/attempts`}
                  className="ae-btn"
                  style={{
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  View attempts →
                </Link>
                <button
                  type="button"
                  className="ae-btn"
                  onClick={closeAssessment}
                >
                  Close assessment
                </button>
              </>
            )}

            {assessment.status === "closed" && (
              <Link
                to={`/assessments/${assessmentId}/attempts`}
                className="ae-btn"
                style={{
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                View attempts →
              </Link>
            )}
          </div>
        </header>

        <div className="ae-badges">
          <span className={`ae-badge ae-badge--${assessment.status}`}>
            {assessment.status}
          </span>
          <span className="ae-badge ae-badge--info">
            {TYPE_LABELS[assessment.assessment_type] ??
              assessment.assessment_type}
          </span>
          <span className="ae-badge ae-badge--info">{totalQ} questions</span>
          <span className="ae-badge ae-badge--info">
            {totalMarks} marks in questions
          </span>
        </div>

        {assessment.description && (
          <div className="ae-summary-card" style={{ marginBottom: 16 }}>
            <div className="ae-summary-label">Description</div>
            <div
              style={{
                fontSize: 14,
                color: "var(--color-text)",
                lineHeight: 1.5,
                marginTop: 4,
                whiteSpace: "pre-wrap",
              }}
            >
              {assessment.description}
            </div>
          </div>
        )}

        {assessment.instructions && (
          <div className="ae-summary-card" style={{ marginBottom: 16 }}>
            <div className="ae-summary-label">Instructions for students</div>
            <div
              style={{
                fontSize: 14,
                color: "var(--color-text)",
                lineHeight: 1.5,
                marginTop: 4,
                whiteSpace: "pre-wrap",
              }}
            >
              {assessment.instructions}
            </div>
          </div>
        )}

        {error && <div className="ae-alert ae-alert--error">{error}</div>}
        {success && <div className="ae-alert ae-alert--success">{success}</div>}

        {Number(totalMarks) !== Number(assessment.total_marks) && (
          <div
            className="ae-alert"
            style={{
              background: "#fef3c7",
              color: "#92400e",
              borderColor: "#fcd34d",
            }}
          >
            ⚠ Question marks ({totalMarks}) don't match the assessment's
            total_marks ({assessment.total_marks}). Update the assessment total
            or adjust question marks.
          </div>
        )}

        <div className="ae-summary">
          <div className="ae-summary-card">
            <div className="ae-summary-label">Questions</div>
            <div className="ae-summary-value">{totalQ}</div>
          </div>
          <div className="ae-summary-card">
            <div className="ae-summary-label">Total marks</div>
            <div className="ae-summary-value">
              {totalMarks} <small>/ {assessment.total_marks}</small>
            </div>
          </div>
          <div className="ae-summary-card">
            <div className="ae-summary-label">Pass mark</div>
            <div className="ae-summary-value">{assessment.pass_mark}</div>
          </div>
        </div>

        <div className="ae-questions-header">
          <h2 className="ae-questions-title">Questions ({totalQ})</h2>
          {!locked && (
            <button
              type="button"
              className="ae-btn ae-btn--primary"
              onClick={() => {
                setEditingQuestion(null);
                setShowQuestionModal(true);
              }}
            >
              + Add question
            </button>
          )}
        </div>

        {totalQ === 0 ? (
          <div className="ae-empty">
            No questions yet.{" "}
            {locked
              ? "This assessment is empty."
              : 'Click "Add question" to start.'}
          </div>
        ) : (
          <div className="ae-questions">
            {assessment.questions.map((q, idx) => (
              <div key={q.id} className="ae-question">
                <div className="ae-question-header">
                  <div>
                    <span className="ae-question-number">Q{idx + 1}</span>
                    <span className="ae-question-type">
                      {QUESTION_TYPE_LABELS[q.question_type] ?? q.question_type}
                    </span>
                    <span className="ae-question-marks">· {q.marks} marks</span>
                  </div>
                  {!locked && (
                    <div className="ae-question-actions">
                      <button
                        className="ae-btn"
                        onClick={() => {
                          setEditingQuestion(q);
                          setShowQuestionModal(true);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className="ae-btn ae-btn--danger"
                        onClick={() => deleteQuestion(q)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
                <div className="ae-question-text">{q.question_text}</div>
                {q.options?.length > 0 && (
                  <div className="ae-question-options">
                    {q.options.map((o, i) => (
                      <div
                        key={o.id ?? i}
                        className={`ae-question-option${
                          o.is_correct ? " ae-question-option--correct" : ""
                        }`}
                      >
                        <span>{String.fromCharCode(65 + i)}.</span>
                        <span>
                          {o.option_text}
                          {o.is_correct && (
                            <span className="ae-question-option-correct-badge">
                              correct
                            </span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showQuestionModal && (
        <QuestionEditorModal
          assessmentId={assessmentId}
          question={editingQuestion}
          onClose={() => {
            setShowQuestionModal(false);
            setEditingQuestion(null);
          }}
          onSaved={() => {
            setShowQuestionModal(false);
            setEditingQuestion(null);
            setSuccess(
              editingQuestion ? "Question updated." : "Question added.",
            );
            load();
          }}
        />
      )}

      {showEditAssessment && (
        <AssessmentEditModal
          assessment={assessment}
          onClose={() => setShowEditAssessment(false)}
          onSaved={() => {
            setShowEditAssessment(false);
            setSuccess("Assessment updated.");
            load();
          }}
        />
      )}

      {showAssignModal && (
        <AssignToBatchesModal
          assessment={assessment}
          onClose={() => setShowAssignModal(false)}
          onSaved={() => {
            setSuccess("Assessment assigned to batch.");
          }}
        />
      )}
    </div>
  );
}
