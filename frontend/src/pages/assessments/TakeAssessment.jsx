import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  assessmentService,
  studentAssessmentService,
} from "../../services/assessment.service.js";
import QuestionAnswer from "./QuestionAnswer.jsx";
import "./Assessments.css";

export default function TakeAssessment() {
  const { batchId, assessmentId } = useParams();
  const navigate = useNavigate();

  const [assessment, setAssessment] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [existingAttempts, setExistingAttempts] = useState([]);
  const [answers, setAnswers] = useState({}); // { questionId: { selected_option_ids, answer_text } }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  // Timer state
  const [timeLeft, setTimeLeft] = useState(null);
  const timerRef = useRef(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const a = await assessmentService.getById(assessmentId);
      setAssessment(a);

      // Check if this is a real assessment — if published, allow attempts
      // Existing attempts view comes from `myAttempts` — we don't expose here
      // so just load whatever's fresh each visit
    } catch (err) {
      setError(err.message ?? "Failed to load assessment");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [assessmentId]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function initAnswers() {
    const map = {};
    for (const q of assessment.questions) {
      map[q.id] = { selected_option_ids: [], answer_text: "" };
    }
    setAnswers(map);
  }

  async function startAttempt() {
    setStarting(true);
    setError(null);
    try {
      const at = await studentAssessmentService.start(batchId, assessmentId);
      setAttempt(at);

      // If resuming an in-progress attempt, we don't have saved answers
      // (backend does save on submit only). So start fresh.
      initAnswers();

      // Start timer if duration is set
      if (assessment.duration_minutes) {
        const startedAt = new Date(at.started_at).getTime();
        const endsAt = startedAt + assessment.duration_minutes * 60 * 1000;

        const tick = () => {
          const remaining = Math.max(
            0,
            Math.floor((endsAt - Date.now()) / 1000),
          );
          setTimeLeft(remaining);
          if (remaining === 0) {
            clearInterval(timerRef.current);
            autoSubmit();
          }
        };
        tick();
        timerRef.current = setInterval(tick, 1000);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setStarting(false);
    }
  }

  function updateAnswer(questionId, newAnswer) {
    setAnswers((prev) => ({ ...prev, [questionId]: newAnswer }));
  }

  async function submit() {
    if (!attempt) return;

    const answeredCount = Object.values(answers).filter(
      (a) => a.answer_text?.trim() || a.selected_option_ids?.length > 0,
    ).length;
    const totalQ = assessment.questions.length;

    if (answeredCount < totalQ) {
      if (
        !confirm(
          `You've answered ${answeredCount} of ${totalQ}. Submit anyway?`,
        )
      ) {
        return;
      }
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload = assessment.questions.map((q) => ({
        question_id: q.id,
        selected_option_ids: answers[q.id]?.selected_option_ids ?? [],
        answer_text: answers[q.id]?.answer_text || null,
      }));
      const result = await studentAssessmentService.submit(
        batchId,
        attempt.id,
        payload,
      );
      if (timerRef.current) clearInterval(timerRef.current);
      setSubmittedResult(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function autoSubmit() {
    if (!submitting) submit();
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  // ---- Render ----

  if (loading) {
    return (
      <div className="ta-page">
        <div className="ta-container">
          <div className="sa-empty">Loading…</div>
        </div>
      </div>
    );
  }

  if (error && !assessment) {
    return (
      <div className="ta-page">
        <div className="ta-container">
          <Link to={`/learning/${batchId}/assessments`} className="sa-back">
            ← Back
          </Link>
          <div className="ae-alert ae-alert--error">{error}</div>
        </div>
      </div>
    );
  }

  // ---- Submitted: results screen ----
  if (submittedResult) {
    const { attempt: at, autoGraded, score } = submittedResult;
    const passed = at.passed;
    const pending = at.status === "submitted"; // has unanswered manual questions

    return (
      <div className="tr-page">
        <div className="tr-container">
          <Link to={`/learning/${batchId}/assessments`} className="sa-back">
            ← Back to assessments
          </Link>
          <div className="tr-result">
            <div className="tr-result-icon">
              {pending ? "⏳" : passed ? "🎉" : "😔"}
            </div>
            <h1 className="tr-result-title">
              {pending
                ? "Submitted for grading"
                : passed
                  ? "Passed!"
                  : "Not passed"}
            </h1>
            {!pending && score !== null && (
              <div className="tr-result-score">
                {Math.round(score)}
                <small> / {assessment.total_marks}</small>
              </div>
            )}
            <div
              className={`tr-result-status ${
                pending
                  ? "tr-result-status--pending"
                  : passed
                    ? "tr-result-status--passed"
                    : "tr-result-status--failed"
              }`}
            >
              {pending
                ? "Your instructor will grade this shortly."
                : passed
                  ? "You met the pass mark."
                  : `Pass mark is ${assessment.pass_mark}.`}
            </div>
            <div className="tr-actions">
              <button
                type="button"
                className="ae-btn"
                onClick={() => navigate(`/learning/${batchId}/assessments`)}
              >
                Back to assessments
              </button>
              <button
                type="button"
                className="ae-btn ae-btn--primary"
                onClick={() => navigate(`/learning/${batchId}`)}
              >
                Back to curriculum
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- Not started: instructions screen ----
  if (!attempt) {
    return (
      <div className="ta-page">
        <div className="ta-container">
          <Link to={`/learning/${batchId}/assessments`} className="sa-back">
            ← Back
          </Link>
          <div className="ta-instructions">
            <h1 className="ta-instructions-title">{assessment.title}</h1>
            <div
              style={{
                fontSize: 13,
                color: "var(--color-text-muted)",
                marginBottom: 16,
              }}
            >
              {assessment.questions.length} questions · {assessment.total_marks}{" "}
              marks · Pass at {assessment.pass_mark}
              {assessment.duration_minutes &&
                ` · ${assessment.duration_minutes} min limit`}
              {assessment.max_attempts
                ? ` · ${assessment.max_attempts} attempts max`
                : " · Unlimited attempts"}
            </div>

            {assessment.instructions && (
              <div className="ta-instructions-text">
                {assessment.instructions}
              </div>
            )}

            {error && <div className="ae-alert ae-alert--error">{error}</div>}

            <button
              type="button"
              className="ta-start-btn"
              onClick={startAttempt}
              disabled={starting}
            >
              {starting ? "Starting…" : "Start assessment"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- Attempt in progress ----
  const answered = Object.values(answers).filter(
    (a) => a.answer_text?.trim() || a.selected_option_ids?.length > 0,
  ).length;

  return (
    <div className="ta-page">
      <div className="ta-container">
        <div className="ta-header">
          <div>
            <h1 className="ta-header-title">{assessment.title}</h1>
            <div className="ta-header-meta">
              Attempt #{attempt.attempt_number} ·{" "}
              {assessment.max_attempts
                ? `max ${assessment.max_attempts}`
                : "unlimited"}{" "}
              · {answered} of {assessment.questions.length} answered
            </div>
          </div>
          {timeLeft !== null && (
            <div
              className={`ta-timer ${
                timeLeft < 60
                  ? "ta-timer--danger"
                  : timeLeft < 300
                    ? "ta-timer--warning"
                    : ""
              }`}
            >
              ⏱ {formatTime(timeLeft)}
            </div>
          )}
        </div>

        {error && <div className="ae-alert ae-alert--error">{error}</div>}

        <div className="ta-questions">
          {assessment.questions.map((q, idx) => (
            <div key={q.id}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--color-primary)",
                  marginBottom: 4,
                }}
              >
                QUESTION {idx + 1}
              </div>
              <QuestionAnswer
                question={q}
                answer={answers[q.id]}
                onChange={(newAnswer) => updateAnswer(q.id, newAnswer)}
              />
            </div>
          ))}
        </div>

        <div className="ta-footer">
          <div className="ta-footer-status">
            {answered} of {assessment.questions.length} answered
          </div>
          <button
            type="button"
            className="ta-submit-btn"
            onClick={submit}
            disabled={submitting}
          >
            {submitting ? "Submitting…" : "Submit assessment"}
          </button>
        </div>
      </div>
    </div>
  );
}
